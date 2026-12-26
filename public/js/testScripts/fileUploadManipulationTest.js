//vvv simplified TEST
// let fileInput = document.getElementById('input-test-file-upload');

// let fileInputButton = document.getElementById('button-test-file-upload');

// fileInputButton.addEventListener('click', () => {
//     console.log('File input value:', fileInput.value);
//     let file = fileInput.files[0];
//     console.log('Selected file:', file);

//     const fileDate = new Date(file.lastModified);
//     console.log('Raw date:', fileDate);
//     console.log('Better Format:',fileDate.toLocaleString());
// });

//vvv test shell for galleryUploadLogic file uploading code

let fileInput = document.getElementById('input-test-file-upload'); //the "browse" button, select files from local drive

let fileUploadButton = document.getElementById('button-test-file-upload'); //the "upload" button

//on page load vv
let fileNo = 1;

fileUploadButton.addEventListener('click', async () => {
    let files = fileInput.files;

    if (files.length > 1)
    {
        addMessageToConsole("> Uploading "+files.length+" files to the server!");
    }
    else
    {
        addMessageToConsole("> Uploading "+files.length+" file to the server!");
    }


    for (const file of files)
    {
        //FILE TESTERS vvv
        console.log('Selected file:', file);
        const fileDate = new Date(file.lastModified);
        // console.log('Raw date:', fileDate);
        console.log('Formatted lastModified:',fileDate.toLocaleString());
        // END FILE TESTER ^^^

        console.log('['+fileNo+'] Preparing to upload:',file.name);

        try
        {
            //vv from galleryUploadLogic.js
            await uploadIndividualFile(file, fileNo);

            // let imagesForGallery = [];
        }
        catch(error)
        {
            console.log('ERROR?',error);
        }

        fileNo++;
    }


    
});