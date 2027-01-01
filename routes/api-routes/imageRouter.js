const router = require("express").Router();

const uploadImageForGalleryWithMulter = require("../../middlewares/multerForGalleryImages");

const {
    updateUserPermissionsAndFiles,
    validateLogin,
    validateAdminAuth,
    validateIsCurator,
    validateIsUploader,
    validateLoginConditionallyForFile,
} = require("../../middlewares/authRemaster");

const {
    createImageDatabaseEntry,
    createVideoDatabaseEntry,
    getImageByUuid,
    generateThumbnailForImageByUuid,
    generateThumbnailForVideoByUuid,
    uploadFileChunkManually,
    createNewGallery,
    createDefaultGallery,
    addImageToGallery,
    sendImageByUuid,
    sendImageThumbnailByUuid,
    sendVideoThumbnailByUuid,

    getImagesByUsername,
    sendImageByMongoId,
    createGalleryFromMongoIds,
    getGalleriesByUsername,
    getGalleryById,
    updateGalleryWithMongoIds

} = require("../../controllers/imageController");

router.post("/uploadFileChunkManually", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, uploadFileChunkManually);

router.post("/createImageDatabaseEntry", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, createImageDatabaseEntry);

router.post("/createVideoDatabaseEntry", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, createVideoDatabaseEntry);

router.post("/createNewGallery", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, createNewGallery);
router.post("/createDefaultGallery", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, createDefaultGallery);
router.post("/addImageToGallery/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, addImageToGallery);

router.get("/sendImageByUuid/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, sendImageByUuid);
router.get("/sendImageThumbnailByUuid/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, sendImageThumbnailByUuid);
router.get("/sendVideoThumbnailByUuid/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, sendVideoThumbnailByUuid);

//vv deprecated in favor of manual chunked upload, but could still be helpful!
router.post("/uploadImageWithMulter", validateLogin, updateUserPermissionsAndFiles, validateIsUploader,
(req, res, next) => {
    uploadImageForGalleryWithMulter.single("uploaded_file")(req, res, (error) => {
      if (error) {

        req.unpipe(); //stop piping the data, it was rejected
        req.resume(); //keep reading the data to finish the request, but it is no longer being saved

        return res.status(400).json({
          success: false,
          message: error.message
        });
      }
      next(); // continue to next middleware if no error
    })
}
, createImageDatabaseEntry);

router.get("/getImageByUuid/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, getImageByUuid); 

router.post("/generateThumbnailForImageByUuid/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, generateThumbnailForImageByUuid);
router.post("/generateThumbnailForVideoByUuid/:uuid", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, generateThumbnailForVideoByUuid);

// router.get("/getImageByMongoId"); 
// router.get("/getImagesByUsername"); 
// router.get("/sendImageByUuid"); 
// router.get("/sendImageByMongoId");

//Gallery routes:
router.get("/getGalleryById/:galleryId", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, getGalleryById); //retrieve gallery object

router.get("/getGalleriesByUsername/:username", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, getGalleriesByUsername); //get all galleries belonging to a user

// router.post("/createNewGallery", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, createNewGallery); //create a new gallery under logged-in user

// router.post("/addImageToGalleryById/:galleryId", validateLogin, updateUserPermissionsAndFiles, validateIsUploader, addImageToGalleryById); //find gallery by its id and 

// router.get("/sendImageById/:imageId", validateLogin, sendImageById);

//OLD ROUTES vvv from first gallery prototypeWS

//get image vvv by its mongo assigned ID (_id)
router.get("/getByMID/:mongoId", validateLogin, sendImageByMongoId);


module.exports = router;