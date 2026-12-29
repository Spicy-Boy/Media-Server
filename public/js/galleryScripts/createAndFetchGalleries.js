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

    
})

//vv fetch galleries by username
// const response = await fetch("/api/image/generateThumbnailForImageByUuid/"+uuid, {
//     method: "POST"
// });