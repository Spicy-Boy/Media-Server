//TLDR call on a list of files to upload them to the user's collection of images and videos
//this script is an adaptation of "simpleUploadLogic.js" from the userPortal page (Original Suicune Delivery Service). It has been adapted to be less hard coded
/* :) */
console.log('Howdy.. LOADING galleryUploadLogic SCRIPT!');
//integrated with console from "updateConsoleWindow.js"
let fileTrackerArray = [];

const uploadImageUrl = "/api/image/uploadFileChunkManually";

async function uploadIndividualFile(file, fileNo)
{
    file.fileNo = fileNo;
    fileTrackerArray[fileNo] = 
    {
        fileName: file.name,
        fileSize: file.size,
        isCanceled: false,
        controller: null
    }

    file.isVideo = false;

    //TESTER vvv
    // console.log(file.type);
    if (isFileImage(file))
    {
        file.isImage = true;

        // addMessageToConsole("> ["+file.fileNo+"] uploading as image.");
        try 
        {
            let uploadSuccess = await uploadImageFile(file, fileNo);
            // let databaseSuccess = false;
            let newImgUuid;


            if (uploadSuccess)
            {
                newImgUuid = await requestDatabaseEntryForImage(file, fileNo);
            }

            if (newImgUuid)
            {
                await addImageToDefaultGallery(file, fileNo, newImgUuid);
            }

            //tester vv
            console.log('About to check',newImgUuid);
            //vv autoGenerateThumbnails is a console variable that can be toggled.
            if (newImgUuid && autoGenerateThumbnails)
            {
                //tester vv
                console.log('Preparing to request thumbnail!');
                await requestThumbnailForImage(file, fileNo, newImgUuid);
            }
        }
        catch(error)
        {
            console.log('ERROR OCCURED DURING UPLOAD -> GALLERY PIPELINE! Image side', error);
            return;
        }

    }
    else if(isFileMP4(file))
    {
        file.isVideo = true;

        //vv generic method, uploads any file regardless of image or video... poor method name lol!
        try 
        {
            let uploadSuccess = await uploadImageFile(file, fileNo);
            let newVidUuid;

            if (uploadSuccess)
            {
                newVidUuid = await requestDatabaseEntryForVideo(file, fileNo);
            }

            if (newVidUuid)
            {
                await addImageToDefaultGallery(file, fileNo, newVidUuid);
            }

            if (newVidUuid && autoGenerateThumbnails)
            {
                console.log('Preparing to request thumbnail!');
                await requestThumbnailForVideo(file, fileNo, newVidUuid);
            }
        }
        catch(error)
        {
            console.log('ERROR OCCURED DURING UPLOAD -> GALLERY PIPELINE! Video side', error);
            return;
        }

    }
    else
    {
        // addMessageToConsole("> ["+file.fileNo+"] REJECTED. Unsupported file type?");
        addSegmentedMessageToConsole(["> ["+file.fileNo+"] ", {text: "REJECTED", color: "red"}, ` ${file.name}. Unsupported file type?`]);
    }

}

async function uploadImageFile(file, fileNo)
{
    let CHUNK_SIZE = 0;
    CHUNK_SIZE = 1048576; //1 MiB (real mb?)

    const chunkCount = Math.ceil(file.size/CHUNK_SIZE);
    addMessageToConsole(`> [${fileNo}] Initializing upload for: ${file.name}`);
    addMessageToConsole(`> [${fileNo}] Preparing ${chunkCount} file chunk(s) of up to ${CHUNK_SIZE} bytes each.`);

    //loop through all the file's chunks based on calculated chunk count (plus an extra loop for any remaining bytes)
    for (let chunkId = 0; chunkId < chunkCount; chunkId++)
    {
        const chunkNumber = chunkId+1;

        //a chunk is a string of bytes sliced based on chunkId position
        const chunk = file.slice(chunkId*CHUNK_SIZE, chunkId*CHUNK_SIZE+CHUNK_SIZE);
        //vv track the upload and cancel it when needed
        const controller = new AbortController();
        fileTrackerArray[fileNo].controller = controller;

        try
        {

            //vv show chunk progress to user
            // addMessageToConsole(`> [${fileNo}] PROGRESS: Uploading chunk #${chunkId+1}/${chunkCount}..`, fileNo);

            const fileCreationDate = new Date(file.lastModified);

            //server request vvv to upload
            const response = await fetch(uploadImageUrl, {
                method: "POST",
                headers: {
                    "content-type": "application/octet-stream",
                    "content-length": chunk.length,
                    "file-name": encodeURIComponent(file.name), //encoded to allow strange characters in name
                    "chunk-id": chunkId,
                    "chunk-count": chunkCount,
                    "lastModified": fileCreationDate,
                },
                body: chunk,
                signal: controller.signal
            });  
            
            const result = await response.json();
            if (result.success)
            {
                addMessageToConsole(`> SERVER: [${fileNo}] Progress- #${chunkId+1}/${chunkCount}..`);

                if (result.uploadComplete)
                {
                    addSegmentedMessageToConsole([`> SERVER: [${fileNo}] `, {text: "FINISHED", color: "green"}, "! "+result.message]);

                    return true;
                }
            }
            else
            {
                // addMessageToConsole(`> SERVER: Failed to upload chunk #${chunkId+1}/${chunkCount}..`);
                addSegmentedMessageToConsole(["> SERVER: ", {text: "FAILURE", color: "red"}, "! "+result.message]);
                break;
            }
        }
        catch (error)
        {
            console.log('!! Something went wrong trying to uploadFileChunk...');
            console.error(error);

            if (error.name === 'AbortError')
            {
                console.log('Manually canceled?');
                addSegmentedMessageToConsole([`> [${fileNo}] `, {text: "CANCELED", color: "red"}, "!"]);
                break;
            }
            else
            {
                addSegmentedMessageToConsole([`> [${fileNo}] `, {text: "FAILED", color: "red"}, "! Did server connection time out?"]);
            }
        }

    }

    return false;
}

async function requestDatabaseEntryForImage(file, fileNo)
{
    addMessageToConsole(`> [${fileNo}] Preparing database entry for new upload..`)
    const formData = new FormData();

    // formData.append("fileName", encodeURIComponent(file.name));
    // formData.append("lastModified", file.lastModified);
    // formData.append("fileType", file.type);

    const response = await fetch("/api/image/createImageDatabaseEntry", {
        method: "POST",
        headers: {
            "filename": encodeURIComponent(file.name), //encode name to allow strange characters
            "lastmodified": file.lastModified,
            "filetype": file.type
        }
    });

    const result = await response.json();
    if (result.success)
    {
        console.log('Successfully created database entry for '+file.name);
        console.log('File uuid: ',result.image.imgId);
        addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);

        //TESTER fetch newly created entry VVV
        // const response2 = await fetch("/api/image/getImageByUuid/"+result.image.imgId, {
        // method: "GET" });
        // const result2 = await response2.json();
        // console.log('ENTRY?',result2);

        //if uploading directly to a gallery, you can save the metadata from the response for use in the next stage vvv
        // imagesForGallery.push(result.image);

        console.log('Retrieved image uuid from server:',result.image.imgId);
        return result.image.imgId;
    }
    else
    {
        console.log('Failed to create database entry for '+file.name);
        addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);
    }
    return null; //sets newImgUuid to null to bypass thumbnail generation
}

async function requestDatabaseEntryForVideo(file, fileNo) 
{
    addMessageToConsole(`> [${fileNo}] Preparing database entry for new video upload.`)

    try
    {
        const response = await fetch("/api/image/createVideoDatabaseEntry", {
            method: "POST",
            headers: {
                "fileName": encodeURIComponent(file.name), //encode name to allow strange characters
                "lastModified": file.lastModified,
                "fileType": file.type
            }
        });

        const result = await response.json();
        if (result.success)
        {
            console.log('Successfully created database entry for '+file.name);
            console.log('File uuid: ',result.image.imgId);
            addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);

            return result.image.imgId;
        }
        else
        {
            console.log('Failed to create database entry for '+file.name);
            addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);
        }

        return null;
    }
    catch(error)
    {
        console.log('!! - Error during database entry creation:',error);
        addSegmentedMessageToConsole(["> ",{text: "ERROR", color: "red"}, ": Server connection issue, failed to create database entry."])
    }
}

async function addImageToDefaultGallery(file, fileNo, imgUuid)
{
    addMessageToConsole(`> [${fileNo}] Registering new image with your default gallery..`)
    //vv check if the gallery variable fetched in createAndFetchGalleries.js is populated
    if (defaultGallery)
    {
        console.log('Preparing to request to add '+file.name+" to the uploads gallery..");

        //vv uuid parameter refers to the image uuid
        try
        {
            const response = await fetch("/api/image/addImageToGallery/"+imgUuid, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    galleryUuid: defaultGallery.galleryId,
                    isVideo: file.isVideo
                })
            });

            const result = await response.json();
            if (result.success)
            {
                console.log('SUCCESS result',result);
                addMessageToConsole("> SERVER: "+result.message);
            }
            else
            {
                console.log('FAIL result',result);
                addMessageToConsole("> SERVER: "+result.message);
            }
        }
        catch(error)
        {
            return console.log('ERROR IN DEFAULT GALLERY UPLOAD: ',error);
        }


    }



}

async function requestThumbnailForImage(file, fileNo, uuid)
{
    addMessageToConsole(`> [${fileNo}] Preparing thumbnail for new upload..`);

    try 
    {
        const response = await fetch("/api/image/generateThumbnailForImageByUuid/"+uuid, {
            method: "POST"
        });

        const result = await response.json();

        if (result.success)
        {
            addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);
        }
        else
        {
            addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);
        }
    }
    catch(error)
    {
        console.log('!! - Error during thumbnail creation:',error);
        return addSegmentedMessageToConsole(["> ",{text: "ERROR", color: "red"}, ": Server connection issue, failed to create thumbnail."]);
    }

}
async function requestThumbnailForVideo(file, fileNo, uuid)
{
    addMessageToConsole(`> [${fileNo}] Preparing thumbnails for new video upload..`);

    try 
    {
        const response = await fetch("/api/image/generateThumbnailForVideoByUuid/"+uuid, {
            method: "POST"
        });

        const result = await response.json();

        if (result.success)
        {
            addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);
        }
        else
        {
            addMessageToConsole(`> SERVER: [${fileNo}] ${result.message}`);
        }
    }
    catch(error)
    {
        console.log('!! - Error during thumbnail creation:',error);
        addSegmentedMessageToConsole(["> ",{text: "ERROR", color: "red"}, ": Server connection issue, failed to create thumbnail."]);
    }

}

function isFileMP4(file)
{
    if (file.type == "video/mp4")
    {
        return true;
    }
    return false;
}

function isFileMOV(file)
{
    if (file.type == "video/quicktime")
    {
        return true;
    }
    return false;
}
function isFileWEBM(file)
{
    if (file.type == "video/webm")
    {
        return true;
    }
    return false;
}
function isFileMKV(file)
{
    if (file.type == "video/x-matroska")
    {
        return true;
    }
    return false;
}
function isFileImage(file)
{
    if (file.type == "image/jpeg")
    {
        return true;
    }
    else if (file.type == "image/jpg")
    {
        return true;
    }
    else if (file.type == "image/png")
    {
        return true;
    }
    else if (file.type == "image/webp")
    {
        return true;
    }
    else if (file.type == "image/gif")
    {
        return true;
    }
    else if(file.type == "image/avif")
    {
        return true;
    }
    return false;
}

//vv OLD button style, doesnt work well
// const cancelButton = document.getElementById("cancel"+fileNo+"");
// cancelButton.addEventListener("click", function () {
//     console.log("HIII");
//     // vv extract the fileNo from the id of the cancel button
//     const fileNumber = this.id.substring("cancel".length);

//     fileTrackerArray[Number(fileNumber)].isCanceled = true;

//     controller.abort();
// });
async function abortUploadByFileNo(fileNo)
{
    if (fileTrackerArray[fileNo])
    {
        fileTrackerArray[Number(fileNo)].isCanceled = true;
        fileTrackerArray[Number(fileNo)].controller.abort();
    }
    else
    {
        console.log('AbortUploadByFileNo: FileNo not found :p');
    }
}
