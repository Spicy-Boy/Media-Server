const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const { v4: uuidv4 } = require('uuid');

const videoSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
        username: { //of person that uploaded video
            type: String,
            required: true,
        },
        imgId: { //same name as imageModel for ease
            type: String,
            required: true,
            default: uuidv4
        },
        size: Number, //in bytes 
        vidWidth: Number, //aspect ratio of video??
        vidHeight: Number,
        runtime: Number,
        videoRotation: {
            type: Number,
            default: 0
        },
        isRotated: {
            type: Boolean,
            default: false
        },
        lastModified: { //the original lastModified date of uploaded file converted to a Date
            //allows one to organize photos by date taken
            type: Date,
            required: true
        },
        dateUploaded: { //date that the image was actually uploaded to the server.. don't get confused!
            type: Date,
            required: true
        },
        fileType: String, //videos like mp4
        location: String, //a file path 
        //file location is saved just in case the .env mail delivery location changes, or some other disaster. This keeps a record of where the file was uploaded originally to aid in future recovery efforts
        hasThumbnail: {
            type: Boolean, //set to true once the thumbnail is complete
            default: false,
        },
        whichThumbnail: {
            type: Number, //ex: 10 means pick uuid_10.jpg, or the thumbnail taken at 10% of video
            default: 10
        }
    }
)

const Video = mongoose.model('Video', videoSchema)

module.exports = Video;