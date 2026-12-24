//script with methods that can add messages to the console window
console.log('HI! LOADING updateConsoleWindow SCRIPT!');

const consoleWindow = document.getElementById('console-window');

const autoSnapConsoleCheckbox = document.getElementById('auto-snap-console-checkbox');
autoSnapConsoleCheckbox.checked = true

const autoGenerateThumbnailsCheckbox = document.getElementById('auto-generate-thumbnails-checkbox');
autoGenerateThumbnailsCheckbox.checked = true;

let snapToConsoleHeight = autoSnapConsoleCheckbox.checked;
let autoGenerateThumbnails = autoGenerateThumbnailsCheckbox.checked;

autoSnapConsoleCheckbox.addEventListener("change", () => {
    // console.log('CHECKED/UNCHECKED BOX!');
    // console.log('CHECKBOX: '+autoSnapConsoleCheckbox.checked+'');

    snapToConsoleHeight = autoSnapConsoleCheckbox.checked;
});

autoGenerateThumbnailsCheckbox.addEventListener("change", () => {
    autoGenerateThumbnails = autoGenerateThumbnailsCheckbox.checked;
});

async function addMessageToConsole(message)
{
    let newMessageDiv = document.createElement('div');
    newMessageDiv.classList.add("console-entry");
    newMessageDiv.innerText = message;
    consoleWindow.appendChild(newMessageDiv);


    //snap to latest messages
    if (snapToConsoleHeight)
    {
        consoleWindow.scrollTop = consoleWindow.scrollHeight;
    }
}

//vvv DEFUNCT, looked so ugly and was hard to actually click
//instead (for now), use /cancel # to cancel an upload
// async function addMessageWithButtonToConsole(message, fileNo)
// {
//     const newMessageDiv = document.createElement('div');
//     newMessageDiv.classList.add('console-entry');

//     newMessageDiv.appendChild(document.createTextNode(message));

//     const span = document.createElement('span');
//     const cancelButton = document.createElement('button');
//     cancelButton.innerText = "X";
//     cancelButton.id = "cancel"+fileNo;
//     cancelButton.className = "console-upload-cancel-button";
//     cancelButton.setAttribute("aria-label", `Cancel upload for ${fileNo}`);

//     span.appendChild(cancelButton);
//     newMessageDiv.appendChild(span);
//     consoleWindow.appendChild(newMessageDiv);

//     //snap to latest messages
//     if (snapToConsoleHeight)
//     {
//         consoleWindow.scrollTop = consoleWindow.scrollHeight;
//     }
// }

async function addSegmentedMessageToConsole(segmentedMessage)
{
    const newMessageDiv = document.createElement('div');
    newMessageDiv.classList.add('console-entry');
    
    //check if argument is set up as a parsable array or just a string
    //ternary operation condition ? if true : if false
    const segments = Array.isArray(segmentedMessage) ? segmentedMessage : [{ text: segmentedMessage }];

    //MODEL for segment vvv
    // [{text, color, className}, {text, color, className}}
    // className can be a style class

    for (const seg of segments)
    {
        if (typeof seg === 'string')
        {
            //if the segment is just plain string, add it as a node (no new line) to the message
            newMessageDiv.appendChild(document.createTextNode(seg));
            continue;
        }

        const span = document.createElement('span');
        span.textContent = seg.text ?? '';
        if (seg.color)
        {
            span.style.color = seg.color;
        }
        if (seg.className)
        {
            span.className = seg.className;
        }
        newMessageDiv.appendChild(span);
    }

    consoleWindow.appendChild(newMessageDiv);

    //snap to latest messages
    if (snapToConsoleHeight)
    {
        consoleWindow.scrollTop = consoleWindow.scrollHeight;
    }

    //TESTER VVV
    // addSegmentedMessageToConsole(["> ", {text: "TEST", color: "red"}, {text: "TEST", color: "green"}, {text: "TEST", color: "blue"}, {text: "TEST :)", color: "pink", className: "spicy-weird"}]);
}