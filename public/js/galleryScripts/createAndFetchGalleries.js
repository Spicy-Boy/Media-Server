console.log('Hey there :) LOADING createAndFetchGalleries SCRIPT');

let galleryCreationWrapper = document.getElementById('gallery-creation-and-selection-wrapper');

if (activeUsername == pageUsername)
{
    //disabled for now!
    // galleryCreationWrapper.classList.remove("hide");
}

//vv query database for a default "username's Uploads" gallery, create it if it doesn't exist. Sends the gallery to the client
createDefaultGallery();

galleryCreationForm = document.getElementById('gallery-creation-form');

galleryCreationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(galleryCreationForm);

    const galleryData = {
        title: formData.get("galleryTitle"),
        description: formData.get("content")
    };

    const response = await fetch("/api/image/createNewGallery", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(galleryData)
    });

    const result = await response.json();
    
    if (result.success)
    {
        addSegmentedMessageToConsole(["> SERVER: ",{text: "SUCCESS", color: "green"}, "! ", result.message])
    }
    else
    {
        addSegmentedMessageToConsole(["> SERVER: ",{text: "FAILED", color: "red"}, "! ", result.message])
    }

})

//vv function to check if user has default "username's images" gallery, creates one if not
let defaultGallery = null;

async function createDefaultGallery()
{
    addMessageToConsole("> Fetching your upload data from the server..")
    const response = await fetch("/api/image/createDefaultGallery", {
        method: "POST",
    });

    const result = await response.json();
    
    if (result.success)
    {
        console.log("SERVER: "+result.message);
        defaultGallery = result.gallery;
        console.log(defaultGallery);
        addMessageToConsole("> Successfully retrieved your uploads!")
    }
    else
    {
        console.log('!! - Unable to fetch default gallery for some reason!');
        console.log("SERVER: "+result.message);
    }
}

//vvv create the HTML associated with a gallery -- give it form
const galleryCreationButton = document.getElementById('createDefaultGalleryHTML');

galleryCreationButton.addEventListener

//vv fetch galleries by username

// });


