const fs = require("fs");
const fs2 = require('fs').promises; //uuhh lol

const User = require("../models/userModel");
const Image = require("../models/imageModel");
const Video = require("../models/videoModel");
const Gallery = require("../models/galleryModel");

const mongoose = require("mongoose");
const sharp = require('sharp');
const path = require("path");
const { v4: uuidv4 } = require('uuid');

const ffprobe = require('ffprobe');
// const ffmpeg = require('ffmpeg');
//vv pure GPT suggestion, hopefully doesn't backfire
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

//vvv almost an identical rip of "uploadInChunks" function from fileController.js, the original suicune chunked upload method
async function uploadFileChunkManually(req, res)
{
    const fileName = decodeURIComponent(req.headers["file-name"]);
    const chunkId = req.headers["chunk-id"];
    const chunkCount = req.headers["chunk-count"];
    const username = req.session.activeUser.username;

    //vv supposedly attempts to retry a chunk if it fails, 10 retries
    let retrying = true;
    let retries = 10;
    const retryDelay = 1000;

    try
    {
        //DELIVERY LOCATION
        let filePath = process.env.MEDIA_DELIVERY_LOCATION+"/"+username+"_media";
        // create local directory for user if it hasn't already been created
        if (!fs.existsSync(filePath)) {
            await fs.mkdir(filePath, (err) => {
                if (err) {
                return console.error(err);
                }
                console.log("MEDIA UPLOAD: New media directory for "+username+" created successfully!");
            });
        }
        //vv add file name
        filePath = filePath+"/"+fileName;

        //vv delete file if it already exists to prevent appending data to existing files
        if (fs.existsSync(filePath) && chunkId == 0)
        {
            console.log('MEDIA UPLOAD: File name '+fileName+' already exists in mailbox, deleting...');
            try
            {
                await fs2.unlink(filePath);
                console.log('MEDIA UPLOAD: Successfully removed '+fileName+" from disc as part of overwrite!");
            }
            catch (error)
            {
                if (error.code !== "ENOENT")
                {
                    console.error("MEDIA UPLOAD: File deletion from disc failed! Not saving changes to database.",error);
                    return res.status(500).json({ success: false, message: "Internal overwrite failure."});
                }
            }

            //WIP: manage database entries too.. if the file has the same name as another, how should that be handled? Should file be renamed for upload?
        }

        const writePromises = [];

        req.on("data", (chunk) => {
            try
            {
                writePromises.push(writeFileWithRetry(filePath, chunk, retries, retryDelay));
            }
            catch (error)
            {
                console.error('MEDIA UPLOAD: Failed to write chunk',(Number(chunkId)+1)+"/"+chunkCount+" of",fileName, error);
                res.status(500).send("Chunk upload got too busy, aborting!");
            }
        });

        req.on("end", async () => {
            //TESTER vvv
            // console.log(`MEDIA UPLOAD: Finished receiving chunk ${chunkId+1}/${chunkCount} of ${fileName}`);
            try
            {
                await Promise.all(writePromises);

                if (Number(chunkId)+1 == chunkCount)
                {
                    console.log("MEDIA UPLOAD: Upload of "+fileName+" complete.");
                    res.status(200).json({
                        success: true,
                        message: `Upload of ${fileName} complete.`,
                        uploadComplete: true
                    });
                }
                else {
                    res.status(200).json({
                        success: true,
                        message: `Finished uploading chunk #${chunkId+1}/${chunkCount}!`,
                        uploadComplete: false
                    });
                }
            }
            catch (error)
            {
                res.status(500).json({
                    success: false,
                    message: `Failed to upload #${chunkId+1}/${chunkCount}!`,
                    uploadComplete: false
                });
            }

        });

        req.on("error", err => {
            console.error('Error receiving chunk', chunkId+1, 'of file', fileName, err);
            res.status(500).json({
                success: false,
                message: `Error uploading chunk #${chunkId+1}/${chunkCount}`,
                uploadComplete: false
            });
        });
    }
    catch(error)
    {
        console.error('MEDIA UPLOAD: Error handling file upload for',fileName,error);
        res.status(500).json({
            success: false,
            message: `Internal server error; error uploading chunk #${chunkId+1}/${chunkCount}`,
            uploadComplete: false
        });
    }
}
//direct vvv rip from fileController.js suicune original method
//vv probably needs to be revisted and re-written, but I'm blowing past that rn :)
async function writeFileWithRetry(filePath, chunk, retries, retryDelay)
{
    return new Promise((resolve, reject) => {
        const tryWrite = (retries) => {
            try
            {
                fs.appendFileSync(filePath, chunk);
                resolve();
            } 
            catch (error)
            {
                if (error.code === 'EBUSY' && retries > 0)
                {
                    console.error("File upload felt busy; retrying in "+retryDelay+" ms..",error);
                    retries--;
                    setTimeout(()=>{tryWrite(retries)}, retryDelay);
                }
                else
                {
                    reject(error);
                }
            }
        }

        tryWrite(retries);
    });
}

//after uploading an image, create an entry to track it
async function createImageDatabaseEntry(req, res)
{
    //Note for future:
    //user's can upload duplicate file names, and a new database entry will be created for each upload even if only one actual unique file exists... this could get messy and should be fixed sometime
    //SOLUTION? Just rename a duplicate file server side with a 1 added to the end?
    try
    {
        // TESTER vvv
        // console.log('Greetings from createImageDatabaseEntry');
        // console.log('REQ: ',req.headers);

        const fileName = decodeURIComponent(req.headers.filename);
        const fileLastModified = req.headers.lastmodified;
        const fileType = req.headers.filetype;

        let username = req.session.activeUser.username;

        //vv file path is constructed based on env variables
        const filePath = process.env.MEDIA_DELIVERY_LOCATION+"/"+username+"_media/"+fileName;

        const fileStats = fs.statSync(filePath);

        //use vv sharp to get width and height from uploaded file
        const metadata = await sharp(filePath).metadata();
        let width = metadata.width;
        let height = metadata.height;

        let uuid = uuidv4();

        let locations = [];
        locations.push({
            location: filePath //first date is automatically recorded by default in the model
        });

        const newImage = new Image({
            name: fileName,
            size: fileStats.size,
            imgWidth: width,
            imgHeight: height,
            lastModified: fileLastModified,
            dateUploaded: new Date(),
            fileType: fileType,
            locations: locations,
            username: username,
            imgId: uuid,
        });

        await newImage.save();

        let messageToUser = "Successfully created database image entry for "+fileName+".";
        console.log("MEDIA UPLOAD: Successfully created database entry for image "+fileName+".");

        res.status(201).json({
            success: true,
            message: messageToUser,
            image: {
                _id: newImage._id,
                imgDate: newImage.lastModified,
                imgId: newImage.imgId,
            }
        });
    }
    catch (error)
    {
        console.log('createImageDatabaseEntry failed:',error);

        //unique rule removed from the imageModel, so vvv deprecated
        if (error.code === 11000)
        {
            return res.status(409).json({
                success: false,
                message: "An image named "+req.file.originalname+" already exists."
            });
        }

        res.status(400).json({
          success: false,
          message: "Failed to create database entry. CONTACT ADMIN!"
        });
    }
}

async function createVideoDatabaseEntry(req, res)
{
    try
    {
        const fileName = decodeURIComponent(req.headers.filename);
        const fileLastModified = req.headers.lastmodified;
        const fileType = req.headers.filetype;
        
        let username = req.session.activeUser.username;
        
        const filePath = process.env.MEDIA_DELIVERY_LOCATION+"/"+username+"_media/"+fileName;

        const fileStats = fs.statSync(filePath);

        //vv extract video metadata using ffprobe
        const metadata = await getVideoMetadata(filePath);

        let width = metadata.width;
        let height = metadata.height;
        let rotation = metadata.rotation;
        let isRotated = metadata.isRotated;
        let duration = metadata.duration;

        let uuid = uuidv4();

        let locations = [];
        locations.push({
            location: filePath
        });

        const newVideo = new Video({
            name: fileName,
            size: fileStats.size,
            vidWidth: width,
            vidHeight: height,
            runtime: duration,
            videoRotation: rotation,
            isRotated: isRotated,
            rotation: rotation,
            lastModified: fileLastModified,
            dateUploaded: new Date(),
            fileType: fileType,
            locations: locations,
            username: username,
            imgId: uuid

        });

        await newVideo.save();
        res.status(201).json({
            success: true,
            message: "Successfully created database video entry for "+fileName+".",
            image: {
                _id: newVideo._id,
                imgDate: newVideo.lastModified,
                imgId: newVideo.imgId,
            }
        });

    }
    catch (error)
    {
        console.log('createVideoDatabaseEntry failed:',error);

        res.status(400).json({
          success: false,
          message: "Failed to create database entry. CONTACT ADMIN!"
        });
    }

}

//complete rip from chatgpt... hope it works!
//vv this function reads a video file and get info, including width, height, rotation
async function getVideoMetadata(filePath)
{
    const { stdout } = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=width,height:stream_tags=rotate:stream_side_data=rotation:format=duration',
        '-of', 'json',
        filePath
    ]);

    const data = JSON.parse(stdout);

    if (!data.streams || data.streams.length === 0)
    {
        throw new Error('No video stream found.');
    }

    const stream = data.streams[0];

    let rotation = 0;

    if (stream.side_data_list)
    {
        const rotationData = stream.side_data_list.find(
            item => item.rotation !== undefined
        );

        if (rotationData)
        {
            rotation = rotationData.rotation;
        }
    }

    if (rotation === 0 && stream.tags && stream.tags.rotate)
    {
        rotation = parseInt(stream.tags.rotate, 10) || 0;
    }

    rotation = ((rotation % 360) + 360) % 360;

    // Get runtime in seconds
    const duration = parseFloat(data.format.duration);

    return {
        width: stream.width,
        height: stream.height,
        rotation: rotation,
        isRotated: rotation === 90 || rotation === 270,
        duration: duration
    };
}

//retrieves a single image by its unique number generated upon creation
async function getImageByUuid(req, res)
{
    let imgId = req.params.uuid;

    try
    {
        const imageObj = await Image.findOne({ imgId });

        let messageToUser = "Successfully retrieved data for "+imageObj.name+".";

        res.status(200).json({
            image: imageObj,
            success: true,
            message: messageToUser,
        });
    }
    catch (error)
    {
        console.log('getImageByUuid failed:',error);

        res.status(400).json({
          success: false,
          message: "Failed to locate image. Wrong uuid?"
        });
    }
}

// vv uses Sharp to generate a 150x150px thumbnail of an image already uploaded to the server 
async function generateThumbnailForImageByUuid(req, res)
{
    let imgId = req.params.uuid;

    try
    {
        const image = await Image.findOne({ imgId });

        const filePath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/"+image.name);

        //create thumbnail path
        const thumbnailDirectoryPath = process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/thumbnails"
        //tries to make the /thumbnails directory if it doesn't exist yet vv
        await fs2.mkdir(thumbnailDirectoryPath, { recursive: true });

        // vvv thumbnail is saved under the image's uuid as a jpg
        const newThumbnailPath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/thumbnails/"+image.imgId+".jpg"); 
    
        await sharp(filePath).resize(150, 150, {
            fit: 'fill', //fills square, distorts image
            background: { r: 0, g: 0, b: 0, alpha: 1 }
        })
        .rotate() //reads the photo's data and orients it properly
        .toFile(newThumbnailPath);

        image.hasThumbnail = true;
        await image.save();

        let messageToUser = "Successfully generated a thumbnail for "+image.name+"!";

        return res.status(200).json({
            success: true,
            message: messageToUser,
        });
    }
    catch (error)
    {
        console.log('generateThumbnailForImageByUuid failed:',error);

        return res.status(400).json({
          success: false,
          message: "Failed to generate a thumbnail for uuid "+imgId+". Contact admin!"
        });
    }
}

//vv uses ffmpeg to get 3 thumbnails. Settings can be changed of course, but I chose 10%, 50%, and 90% of runtime as spots to pull from
async function generateThumbnailForVideoByUuid(req, res)
{
    let imgId = req.params.uuid;

    try
    {
        const video = await Video.findOne({ imgId });

        const filePath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+video.username+"_media/"+video.name);

        //create thumbnail path
        const thumbnailDirectoryPath = process.env.MEDIA_DELIVERY_LOCATION+"/"+video.username+"_media/thumbnails"

        await fs2.mkdir(thumbnailDirectoryPath, { recursive: true });

        //vv get video length from DB object
        const duration = Number(video.runtime);

        // Thumbnail positions, adjustable!
        const percentages = [10, 50, 90];
        // Generated thumbnails go here vvv
        const thumbnails = [];

        for (const percentage of percentages)
        {
            const timestamp = duration * (percentage / 100);

            const thumbnailFileName = `${imgId}_${percentage}.jpg`;

            const thumbnailPath = path.join(
                thumbnailDirectoryPath,
                thumbnailFileName
            );

            // Generate thumbnail using FFmpeg
            await execFileAsync('ffmpeg', [
                '-hide_banner',
                '-loglevel', 'error',
                '-y',

                '-ss', timestamp.toFixed(3),
                '-i', filePath,

                '-frames:v', '1',

                '-vf',
                'scale=150:150:force_original_aspect_ratio=increase,crop=150:150,setsar=1',

                '-q:v', '3',

                thumbnailPath
            ]);

            //vv some data u could send to client.. if u want uwu
            // thumbnails.push({
            //     percentage: percentage,
            //     filename: thumbnailFileName,
            //     path: thumbnailPath
            // });
        }  
        
        video.hasThumbnail = true;
        await video.save();
        
        return res.status(200).json({
            success: true,
            message: 'Successfully generated video thumbnails.',
        });

    }
    catch (error)
    {
        console.log('generateThumbnailForVideoByUuid failed:',error);

        return res.status(400).json({
          success: false,
          message: "Failed to generate a video thumbnail for uuid "+imgId+". Contact admin!"
        });        
    }
}

// vv creates an empty gallery with some basic information to start
async function createNewGallery(req, res)
{
    const title = req.body.title;
    const galleryDescription = req.body.galleryDescription;
    const creator = req.session.activeUser.username;

    try 
    {
        const newGallery = new Gallery({
            title: title,
            galleryDescription: galleryDescription,
            creator: creator,
            sectionsByModifiedDate: [],
        });

        await newGallery.save();

        return res.status(201).json({
            success: true,
            message: `Successfully created new empty gallery "${title}"!`,
        });
    }
    catch (error)
    {
        console.log('createNewGallery failed:',error);

        return res.status(400).json({
          success: false,
          message: "Failed to create the new gallery. Contact ADMIN!"
        });
    }
}

async function createDefaultGallery(req, res)
{
    let username = req.session.activeUser.username

    try
    {
        let gallery = await Gallery.findOne({ 
            creator: username,
            title: `${username}'s Uploads`,
        });

        let message = "";

        if (!gallery)
        {
            message = "Default gallery didn't exist, created it!"

            //if gallery doesn't exist vvv create it!
            const newGallery = new Gallery({
                title: `${username}'s Uploads`,
                galleryDescription: "This is every piece of media that "+username+" has uploaded through the Smeargle Image Service.",
                creator: username,
                sectionsByModifiedDate: [],
            });

            await newGallery.save();

            gallery = newGallery;
        }
        else
        {
            message = username+"'s default gallery already exists!";
        }

        return res.status(201).json({
            success: true,
            message: message,
            gallery: gallery,
        });

    }
    catch (error)
    {
        console.log('getGalleriesByUsername failed:',error);

        return res.status(400).json({
          success: false,
          message: "Failed to retrieve default gallery for "+username+". Contact admin?",
          gallery: {title: "UNAVAILABLE"},
        });
    }
}

async function addImageToGallery(req, res)
{
    const galleryId = req.body.galleryUuid;
    const imgId = req.params.uuid;
    const isVideo = req.body.isVideo;

    //TESTER vvv
    // console.log('galleryId',galleryId);
    // console.log('imgId',imgId);
    // console.log(isVideo);

    try
    {
        let gallery = await Gallery.findOne({ 
            galleryId: galleryId,
        });

        if (!gallery)
        {
            return res.status(400).json({
                success: false,
                message: "Could not find gallery. Wrong id?",
            });
        }

        let image; 
        if (req.body.isVideo)
        {
            image = await Video.findOne({ 
                imgId: imgId,
            });

            if (!image)
            {
                return res.status(400).json({
                    success: false,
                    message: "Could not find video. Wrong id?",
                });
            }
        }
        else
        {
            image = await Image.findOne({ 
                imgId: imgId,
            });

            if (!image)
            {
                return res.status(400).json({
                    success: false,
                    message: "Could not find image. Wrong id?",
                });
            }
        }

        let imageLastModifiedDate = image.lastModified;
        let newSectionDate = truncateDate(imageLastModifiedDate);

        //vv check to see if gallery has any sections yet. If empty, create a section and push it
        if (gallery.sectionsByModifiedDate.length === 0)
        {
            gallery.sectionsByModifiedDate.push({
                sectionDate: newSectionDate,
                sectionTitle: "",
                sectionDescription: "",
                sectionFeaturedImage: imgId,
                images: [
                    {
                        _id: image._id,
                        uuid: imgId,
                        lastModified: image.lastModified,
                        imgUploader: req.session.activeUser.username,
                        listed: true,
                        imgDescription: "",
                        isFavorite: false,
                        fileType: image.fileType,
                        name: image.name,
                        size: image.size
                    }
                ],
            });
        }
        else
        {
            let imageSectionDate = truncateDate(imageLastModifiedDate);

            let dateMatchFound = false;

            gallery.sectionsByModifiedDate.forEach(section => {

                //TESTER vvv
                // console.log('Iterating section date',section);

                if (isSameDay(section.sectionDate, imageSectionDate))
                {
                    section.images.push({
                        _id: image._id,
                        uuid: imgId,
                        lastModified: image.lastModified,
                        imgUploader: req.session.activeUser.username,
                        listed: true,
                        imgDescription: "",
                        isFavorite: false,
                        fileType: image.fileType,
                        name: image.name,
                        size: image.size
                    });

                    // Sort newest to oldest
                    section.images.sort((a, b) => 
                        new Date(b.lastModified) - new Date(a.lastModified)
                    );

                    dateMatchFound = true;
                }
            });

            //if the image doesn't fit into any existing section, create new section and push this image into it
            if (!dateMatchFound)
            {
                //vv this is repeat code from above. Consider making a FUNCTION for this so you don't have to manage two different push areas ;p
                gallery.sectionsByModifiedDate.push({
                    sectionDate: newSectionDate,
                    sectionTitle: "",
                    sectionDescription: "",
                    sectionFeaturedImage: imgId,
                    images: [
                        {
                            _id: image._id,
                            uuid: imgId,
                            lastModified: image.lastModified,
                            imgUploader: req.session.activeUser.username,
                            listed: true,
                            imgDescription: "",
                            isFavorite: false,
                            fileType: image.fileType,
                            name: image.name,
                            size: image.size
                        }
                    ],
                });

                //Sort sections newest to oldest
                gallery.sectionsByModifiedDate.sort((a, b) =>
                    new Date(b.sectionDate) - new Date(a.sectionDate)
                );
            }
        }



        
        await gallery.save();

        return res.status(201).json({
            success: true,
            message: 'Successfully added new image to gallery!',
            gallery: gallery
        });

    }
    catch (error)
    {
        console.log('addImageToGallery failed:',error);

        return res.status(400).json({
          success: false,
          message: "Failed to add requested image to gallery. Contact admin!",
        });
    }
}

//date testing functions for use in gallery organization!
function isSameDay(date1, date2)
{
    if (date1.getFullYear() === date2.getFullYear() //returns 4 digit year
    && date1.getMonth() === date2.getMonth() //returns month as number 1-12
    && date1.getDate() === date2.getDate()) //returns day of month 1-31
    {
        return true;
    }
    return false;
}

//vv reduces a date object to year, month, date no hanging time
function truncateDate(date)
{
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

async function sendImageByUuid(req, res)
{
    const uuid = req.params.uuid;
    try
    {
        const image = await Image.findOne({ 
            imgId: uuid,
        });

        // console.log('IMAGE:',image);

        const defaultPath = path.join(
        __dirname,
        '../public/images/no_thumbnail.png'
    );

        if (!image)
        {
            console.log('NO IMAGE FOUND LOL');
            return res.status(200).sendFile(defaultPath);
        }

        const filePath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/"+image.name);

        return res.status(200).sendFile(filePath);
        // return res.status(200).sendFile(defaultPath);
    }
    catch (error)
    {
        console.log('sendImageByUuid failed:',error);
        return res.status(400).json({
          success: false,
          message: "Failed to retrieve image from server..."
        });
    } 
}

async function sendImageThumbnailByUuid(req, res)
{
    const uuid = req.params.uuid;
    try
    {
        const image = await Image.findOne({ 
            imgId: uuid,
        });

        // console.log('IMAGE:',image);

        const defaultPath = path.join(
        __dirname,
        '../public/images/no_thumbnail.png');

        if (!image)
        {
            console.log('NO IMAGE FOUND LOL');
            return res.status(200).sendFile(defaultPath);
        }
        
        const filePath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/thumbnails/"+uuid+".jpg");

        return res.status(200).sendFile(filePath);
        // return res.status(200).sendFile(defaultPath);
    }
    catch (error)
    {
        console.log('sendImageThumbnailByUuid failed:',error);
        return res.status(400).json({
          success: false,
          message: "Failed to retrieve image from server..."
        });
    } 
}

async function sendVideoThumbnailByUuid(req, res)
{
    const uuid = req.params.uuid;
    try
    {
        const image = await Video.findOne({ 
            imgId: uuid,
        });

        // console.log('IMAGE:',image);

        const defaultPath = path.join(
        __dirname,
        '../public/images/no_thumbnail.png'
    );

        if (!image)
        {
            console.log('NO IMAGE FOUND LOL');
            return res.status(200).sendFile(defaultPath);
        }
        
        const filePath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/thumbnails/"+uuid+"_50.jpg");

        return res.status(200).sendFile(filePath);
        // return res.status(200).sendFile(defaultPath);
    }
    catch (error)
    {
        console.log('sendImageThumbnailByUuid failed:',error);
        return res.status(400).json({
          success: false,
          message: "Failed to retrieve image from server..."
        });
    } 
}

async function getGalleriesByUsername(req, res)
{
    let username = req.params.username;

    try
    {
        const galleries = await Gallery.find({ creator: username });

        if (galleries.length > 0)
        {
            return res.status(201).json({
                galleries: galleries,
                success: true,
                message: "Successfully found gallery data for "+username+"."
            });
        }
        else
        {
            return res.status(400).json({
                success: false,
                message: "No galleries found for "+username+"."
            });
        }
    }
    catch (error)
    {
        console.log('getGalleriesByUsername failed:',error);

        return res.status(400).json({
          success: false,
          message: "Failed to retrieve galleries for "+username+"."
        });
    }
}

async function getGalleryByUuid(req, res)
{

}

async function getImagesByUsername(req, res)
{
    let username = req.params.username;

    try
    {
        const images = await Image.find({ username }).sort({ imgDate: 1 });

        return res.status(200).send(images);
    }
    catch (error)
    {
        console.log('getImagesByUsername failed:',error);
        return res.status(400).json({
          success: false,
          message: "Failed to retrieve images from server - internal error!"
        });
    }
}

// async function sendImageById(req, res)
// {
//     let imgId = req.params.imageId

//     try
//     {
//         const image = await Image.find({ imgId });

//         return res.status(200).send(image);
//     }
//     catch (error)
//     {
//         console.log('sendImagesById failed:',error);
//         return res.status(400).json({
//           success: false,
//           errorMsg: "Failed to retrieve image from server - internal error!"
//         });
//     }
// }

//vv uses the mongoDB unique _id to find the right image document.. supposedly faster?
async function sendImageByMongoId(req, res)
{
    let mongoId = req.params.mongoId;

    try
    {
        const image = await Image.findById(mongoId);

        // image location --> process.env.IMAGE_DELIVERY_LOCATION+"/"+img.username+"_images/"+img.name;

        const filePath = path.resolve(process.env.MEDIA_DELIVERY_LOCATION+"/"+image.username+"_media/"+image.name);

        //TESTER vv
        // console.log('FILEPATH:',filePath);

        return res.status(200).sendFile(filePath);
    }
    catch (error)
    {
        console.log('sendImagesById failed:',error);
        return res.status(400).json({
          success: false,
          errorMsg: "Failed to retrieve image from server - is the ID correct in the url?"
        });
    } 
}

// vv entirely chat gpt function, it is now 5:41 am Friday 9/19/25
// vv update many days later: I'm not sure I needed this at all
//DEPRECATED!!!!!!
// function getPhotoTakenDate(filePath) {
//     try {
//         const buffer = fs.readFileSync(filePath);      // Read the file into a buffer
//         const parser = ExifParser.create(buffer);      // Create EXIF parser
//         const result = parser.parse();                 // Parse EXIF data

//         // DateTimeOriginal tag is the date photo was taken
//         const timestamp = result.tags.DateTimeOriginal;

//         if (timestamp) {
//             return new Date(timestamp * 1000);        // Convert UNIX timestamp to JS Date
//         } else {
//             return false;                       // fallback to Jan 1, 1970
//         }
//     } catch (err) {
//         console.error("Refering to modified date -> Failed to read EXIF data:", err);
//         return false;                           // fallback
//     }
// }

//vv so named because it uses the mongoDB auto-generated img._id's to query the db instead of my own imgId UUIDs 

async function createGalleryFromMongoIds(req, res)
{
    //UNDER CONSTRUCTION!
    // try
    // {
    //     let title = req.body.title;
    //     let creator = req.session.activeUser.username;
    //     let imageIds = req.body.imageIds;
        
    //     //this is chatgpt magic vvv db aggregation
    //     //UPDATE 4/11 this is totally busted and doesn't place images in the right day.
    //     const groupedImages = await Image.aggregate([
    //         { $match: { _id: { $in: imageIds.map(id => new mongoose.Types.ObjectId(id)) } } },
    //         { $sort: { imgDate: 1 } }, //sort images oldest -> newest
    //         {
    //             $group: {
    //                 _id: { $dateToString: { format: "%Y-%m-%d", date: "$imgDate" } }, //_id comes out as a Y/M/D format
    //                 images: { $push: 
    //                     {
    //                     _id: "$_id",
    //                     imgDate: "$imgDate" 
    //                     }
    //                 },
    //                 // featuredImage: { $first: "$_id" } // first image of the day
    //             }
    //         },
    //         { $sort: { _id: 1 } } // oldest to newest
    //     ]);

    //     const days = groupedImages.map(dayGroup => ({
    //         date: new Date(dayGroup._id), //_id is the Y/M/D format
    //         images: dayGroup.images
    //     }));

    //     const gallery = new Gallery({
    //         title,
    //         creator,
    //         days
    //     });

    //     await gallery.save();

    //     res.status(201).json({success: true, gallery, errorMsg: "Successfully created gallery '"+title+"'"});

    // }
    // catch (error)
    // {
    //     console.log('ERROR CREATING Gallery:',error);
    //     res.status(400).json({
    //       success: false,
    //       errorMsg: "Failed to create the gallery!"
    //     });
    // }
}

async function updateGalleryWithMongoIds(req, res)
{
    // UNDER CONSTRUCTION!!!
    // try
    // {
    //     //CAUTION: Chatgpt wrote this function ;_;
    //     const galleryId = req.params.galleryId;
    //     const newImages = req.body.imageList; // array of { _id, imgDate }

    //     if (!Array.isArray(newImages) || newImages.length === 0) {
    //         return res.status(400).json({ success: false, errorMsg: "No images provided to update." });
    //     }

    //     // Fetch the gallery
    //     const gallery = await Gallery.findOne({ galleryId: galleryId });
    //     if (!gallery) {
    //         return res.status(404).json({ success: false, errorMsg: "Gallery not found." });
    //     }

    //     // Insert each image into the correct day
    //     newImages.forEach(img => {
    //         const imgDayStr = new Date(img.imgDate).toISOString().slice(0, 10); // "YYYY-MM-DD"
    //         let day = gallery.days.find(d => d.date.toISOString().slice(0, 10) === imgDayStr);

    //         if (day) {
    //             // Day exists → push new image
    //             day.images.push(img);
    //             // Sort images within the day by imgDate
    //             day.images.sort((a, b) => new Date(a.imgDate) - new Date(b.imgDate));
    //         } else {
    //             // Day doesn't exist → create new day
    //             gallery.days.push({
    //                 date: new Date(imgDayStr),
    //                 images: [img],
    //                 featuredImage: img._id // optional: first image of the day
    //             });
    //         }
    //     });

    //     // Sort days in gallery by date
    //     gallery.days.sort((a, b) => new Date(a.date) - new Date(b.date));

    //     await gallery.save();

    //     res.status(200).json({ 
    //         success: true, 
    //         gallery,
    //         errorMsg: "Gallery updated successfully" });
    // } 
    // catch(error)
    // {
    //     console.log('ERROR OCCURRED UPDATING A GALLERY:',error);
    //     return res.status(400).json({
    //       success: false,
    //       errorMsg: "Failed to update the gallery!"
    //     });
    // }
}

async function getGalleryById(req, res)
{

    //UNDER CONSTRUCTION!!!
//     let galleryId = req.params.galleryId;

//     try
//     {

//         const gallery = await Gallery.find({ galleryId });

//         if (!gallery)
//         {
//             return res.status(404).json({
//                 success: false,
//                 errorMsg: "Gallery not found."
//             });
//         }

//         return res.status(200).send(gallery[0]);
//     }
//     catch (error)
//     {
//         console.log('ERROR getting gallery:',error);
//         return res.status(400).json({
//           success: false,
//           errorMsg: "Failed to find the gallery!"
//         });
//     }
}

// async function getGalleriesByUsername(req, res)
// {
    //UNDER CONSTRUCTION!!!
//     let username = req.params.username;

//     //TESTER vv
//     // console.log('Username:',username);

//     try
//     {
//         const galleries = await Gallery.find({ creator: username });

//         if (!galleries.length)
//         {
//             return res.status(404).json({
//                 success: false,
//                 errorMsg: "Galleries not found. Correct username?"
//             });
//         }

//         //TESTER vv
//         // console.log('Galleries:',galleries);

//         // return res.status(200).send(galleries);
//         return res.status(200).json({
//                 success: true,
//                 errorMsg: "Galleries found!",
//                 galleries: galleries
//             });
        
//     }
//     catch (error)
//     {
//         console.log('ERROR getting galleries:',error);
//         return res.status(400).json({
//           success: false,
//           errorMsg: "Failed to find the galleries!"
//         });
//     }
// }

module.exports = {
    createImageDatabaseEntry,
    createVideoDatabaseEntry,
    uploadFileChunkManually,
    getImageByUuid,
    sendImageByUuid,
    sendImageThumbnailByUuid,
    sendVideoThumbnailByUuid,
    generateThumbnailForImageByUuid,
    generateThumbnailForVideoByUuid,

    //vv are these done? I don't recall. Review them
    createNewGallery,
    createDefaultGallery,
    addImageToGallery,

    getGalleriesByUsername,
    getGalleryByUuid,

    //vv old, need to be reviewed
    getImagesByUsername,
    sendImageByMongoId,
    createGalleryFromMongoIds,
    updateGalleryWithMongoIds,
    // getGalleriesByUsername,
    getGalleryById
};