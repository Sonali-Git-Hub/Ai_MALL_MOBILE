import express from 'express';
import multer from 'multer';
import { synthesizeSpeech, synthesizeFile, transcribeAudio } from '../controllers/voiceController.js';

const router = express.Router();
const audioUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 },
});

router.post('/synthesize', synthesizeSpeech);
router.post('/synthesize-file', synthesizeFile);
router.post('/transcribe', audioUpload.single('audio'), transcribeAudio);

export default router;
