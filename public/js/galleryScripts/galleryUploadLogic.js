//TLDR call on a list of files to upload them to the user's collection of images and videos
//this script is an adaptation of "simpleUploadLogic.js" from the userPortal page (Original Suicune Delivery Service). It has been adapted to be less hard coded
/* :) */

async function uploadIndividualFile(file)
{

    if (isFileMP4(file))
    {
        console.log('YES, IS MP4!');
    }
    else 
    {
        console.log('Not mp4 idiot');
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
    if (file.type == "vodeo/x-matroska")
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
    else if(file.type == "image/")
    {
        return true;
    }
    return false;
}

