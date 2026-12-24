//reads commands entered into the line when enter is pressed
console.log(':_: LOADING parseConsoleCommands SCRIPT!!!');
const commandLine = document.getElementById('command-line');
commandLine.value = "";

commandLine.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing) 
    {
        return;
    }

    event.preventDefault(); // stops form submission / newline
    const command = commandLine.value.trim();
  
    if (!command)
    {
        return;
    }

    addMessageToConsole("> "+command);
    parseCommand(command);

    commandLine.value = "";
    return;
});

function parseCommand(command)
{
    let firstCharacter = command.charAt(0);
    if (!firstCharacter == "/")
    {
        //won't process at all
        return;
    }

    command = command.slice(1);

    let parts = command.split(" ");

    if (parts[0] == "helloworld")
    {
        addMessageToConsole("> HELLO!");
    }
    else if (parts[0] == "cancel" || parts[0] == "c")
    {
        let fileNo
        if (parts[1])
        {
            fileNo = Number(parts[1]);
        }
        else
        {
            addMessageToConsole("> 🖥️: Invalid integer. Try '/cancel 1'");
            return;
        }

        if (fileNo && fileNo > -1)
        {
            // console.log('YES!');

            //vv function from galleryUploadLogic.js
            abortUploadByFileNo(fileNo);
            return;
        }
        else
        {
            addMessageToConsole("> 🖥️: Invalid file number. Try '/cancel 1'");
            console.log('NO!!');
            return;
        }
    }
    else
    {
        console.log('COMMAND LINE: Unknown command');
        return;
    }
}