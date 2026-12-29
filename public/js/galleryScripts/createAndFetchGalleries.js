console.log('Hey there :) LOADING createAndFetchGalleries SCRIPT');

let galleryCreationWrapper = document.getElementById('gallery-creation-and-selection-wrapper');

if (activeUsername == pageUsername)
{
    galleryCreationWrapper.classList.remove("hide");
}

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

//vv fetch galleries by username

// });