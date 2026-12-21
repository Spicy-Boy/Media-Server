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

fileUploadButton.addEventListener('click', () => {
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

        console.log('['+fileNo+'] PREPARING to UPLOAD:',file.name);
        addMessageToConsole(`> [${fileNo}] Uploading: ${file.name}`);

        //vv from galleryUploadLogic.js
        uploadIndividualFile(file, fileNo);

        fileNo++;
    }


    
});