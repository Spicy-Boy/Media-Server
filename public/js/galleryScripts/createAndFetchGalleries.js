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
const galleryCreationButton = document.getElementById('buttonCreateDefaultGalleryHTML');

let hasBeenClicked = false;

galleryCreationButton.addEventListener("click",() => {
    if (hasBeenClicked)
    {
        return;
    }

    galleryCreationButton.classList.add("hide");

    console.log('BUTTON PUSHED -> PREPARING TO CONSTRUCT GALLERY DOM! From variable defaultGallery populated in createDefaultGallery()');
    addMessageToConsole("> PREPARING GALLERY DOM FOR YOUR VIEWING PLEASURE.  :)");

    const galleryContainer = document.getElementById('gallery-container');

    //vv set title ;_;
    const title = document.createElement('h1');
    title.classList.add("margins-auto");
    title.classList.add("tac");
    title.innerText = defaultGallery.title;
    galleryContainer.appendChild(title);
    const description = document.createElement('h3');
    description.classList.add("margins-auto");
    description.classList.add("tac");
    description.innerText = defaultGallery.galleryDescription;
    galleryContainer.appendChild(description);
    const line = document.createElement('hr');
    galleryContainer.appendChild(line);

    const sectionTemplate = document.getElementById('gallery-day-template');

    const thumbnailTemplate = document.getElementById('gallery-image-template');

    // let sectionIncrementer = [];
    // let i = 0;
    // sectionIncrementer.push({
    //     seekerIndex: i,
    //     date: section.sectionDate,
    //     images: section.images
    // });

    defaultGallery.sectionsByModifiedDate.forEach((section, index) => {

        //TESTER vvv
        // console.log("section",section);
        const day = sectionTemplate.content.cloneNode(true);
        const dayElement = day.querySelector(".gallery-segment-day");
        day.querySelector(".gallery-date-header").textContent = formatDateForSection(section.sectionDate);
        day.querySelector(".gallery-date-header").classList.add("padding-left-desktop");
        day.querySelector(".gallery-date-header").classList.add("mobile-centered");

        const displayImagesButton = document.createElement('button');
        displayImagesButton.classList.add("margins-auto");
        displayImagesButton.classList.add("tac");
        displayImagesButton.classList.add("width-125px");
        displayImagesButton.classList.add("display-block");
        displayImagesButton.innerText = "< SEE IMAGES >"

        displayImagesButton.addEventListener("click",() => {
            //TESTER vvv
            // console.log('Generating gallery section',section.sectionDate);

            displayImagesButton.classList.add("hide");

            const sectionImages = dayElement.querySelector(".gallery-picture-container");

            section.images.forEach(image => {

                const thumbnailDiv = thumbnailTemplate.content.cloneNode(true);
                
                const thumbnailImage = thumbnailDiv.querySelector(".gallery-image");
                const thumbnailDescription = thumbnailDiv.querySelector(".gallery-image-description");
                thumbnailDescription.innerText = image.name+"\n"+image.fileType;

                let imageUrl = "/images/no_thumbnail.png"

                //tester vvv
                // console.log('filetype:',image.fileType);
                if (isFileImageStringChecker(image.fileType))
                {
                    imageUrl = "/api/image/sendImageThumbnailByUuid/"+image.uuid;
                }
                else if(isFileMP4StringChecker(image.fileType))
                {
                    imageUrl = "/api/image/sendVideoThumbnailByUuid/"+image.uuid;
                }
                
                thumbnailImage.style.backgroundImage = `url(${imageUrl})`;

                sectionImages.appendChild(thumbnailDiv);
            });

        });

        day.appendChild(displayImagesButton);

        galleryContainer.appendChild(day);
        galleryContainer.appendChild(line.cloneNode(true));

    });

});

//vv function to make a pretty string out of a section date
function formatDateForSection(dateString) {
    let date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function isFileImageStringChecker(string)
{
    if (string == "image/jpeg")
    {
        return true;
    }
    else if (string == "image/png")
    {
        return true;
    }
    else if (string == "image/webp")
    {
        return true;
    }
    else if (string == "image/gif")
    {
        return true;
    }
    else if(string == "image/avif")
    {
        return true;
    }
    return false;
}
function isFileMP4StringChecker(string)
{
    if (string == "video/mp4")
    {
        return true;
    }
    return false;
}

//vv fetch galleries by username

// });


