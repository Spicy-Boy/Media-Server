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
        isCanceled: false
    }

    //TESTER vvv
    // console.log(file.type);
    if (isFileImage(file))
    {
        // addMessageToConsole("> ["+file.fileNo+"] uploading as image.");
        uploadImageFile(file, fileNo);
    }
    else if(isFileMP4(file))
    {
        addMessageToConsole("MP4 FILE UPLOAD NOT YET SUPPORTED! WIP.");
    }
    else
    {
        // addMessageToConsole("> ["+file.fileNo+"] REJECTED. Unsupported file type?");
        addSegmentedMessageToConsole(["> ["+file.fileNo+"] ", {text: "REJECTED", color: "red"}, ". Unsupported file type?"]);
    }

}

async function uploadImageFile(file, fileNo)
{
    let CHUNK_SIZE = 0;
    CHUNK_SIZE = 1048576; //1 MiB (real mb?)

    const chunkCount = Math.ceil(file.size/CHUNK_SIZE);
    addMessageToConsole(`> [${fileNo}] Initializing upload for: ${file.name}`);
    addMessageToConsole(`> [${fileNo}] Preparing ${chunkCount} file chunks of up to ${CHUNK_SIZE} bytes each.`);

    //loop through all the file's chunks based on calculated chunk count (plus an extra loop for any remaining bytes)
    for (let chunkId = 0; chunkId < chunkCount; chunkId++)
    {
        const chunkNumber = chunkId+1;

        //a chunk is a string of bytes sliced based on chunkId position
        const chunk = file.slice(chunkId*CHUNK_SIZE, chunkId*CHUNK_SIZE+CHUNK_SIZE);

        try
        {
            const controller = new AbortController();
            const signal = controller.signal;

            //vv function creates cancel button
            addMessageWithButtonToConsole(`> [${fileNo}] PROGRESS: Uploading chunk #${chunkId+1}/${chunkCount}. Cancel? >>> `, fileNo);

            const cancelButton = document.getElementById("cancel"+fileNo);
            cancelButton.addEventListener("click", function () {
                // console.log(this);
                // vv extract the fileNo from the id of the cancel button
                const fileNumber = this.id.substring("cancel".length);

                fileTrackerArray[Number(fileNumber)].isCanceled = true;

                controller.abort();
            });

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
                signal: signal
            });  
            
            const result = await response.json();
            if (result.success)
            {
                console.log(`SERVER RESPONDED: Successfully uploaded chunk #${chunkId+1}`);
            }
            else
            {
                console.log(`SERVER RESPONDED BADLY: Failed to upload chunk #${chunkId+1}`);
            }
        }
        catch (error)
        {
            console.log('!! Something went wrong trying to uploadFileChunk...');
            console.error(error);

            if (error.name === 'AbortError')
            {
                addMessageToConsole(`> [${fileNo}] CANCELED UPLOAD!`);
            }
            else
            {
                addMessageToConsole(`> [${fileNo}] UPLOAD FAILED SOMEHOW...`);
            }
            return;
        }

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

