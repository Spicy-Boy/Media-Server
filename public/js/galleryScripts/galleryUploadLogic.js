//TLDR call on a list of files to upload them to the user's collection of images and videos
//this script is an adaptation of "simpleUploadLogic.js" from the userPortal page (Original Suicune Delivery Service). It has been adapted to be less hard coded
/* :) */
console.log('LOADING galleryUploadLogic.js');
//integrated with console from "updateConsoleWindow.js"
let fileTrackerArray = [];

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
        // addMessageToConsole("> ["+file.fileNo+"] uploading as mp4.");
    }
    else
    {
        // addMessageToConsole("> ["+file.fileNo+"] REJECTED. Unsupported file type?");
        addSegmentedMessageToConsole(["> ["+file.fileNo+"] ", {text: "REJECTED", color: "red"}, ". Unsupported file type?"]);W
    }

}

async function uploadImageFile(file, fileNo)
{
    let CHUNK_SIZE = 0;
    CHUNK_SIZE = 1048576; //1 MiB (real mb?)

    const chunkCount = Math.ceil(file.size/CHUNK_SIZE);
    addMessageToConsole(`> [${fileNo}] Initializing upload for: ${file.name}`);
    addMessageToConsole(`> [${fileNo}] Uploading ${chunkCount} chunks of ${CHUNK_SIZE} bytes each.`);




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

