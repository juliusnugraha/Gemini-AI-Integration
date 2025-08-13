const express = require('express');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
const multer = require('multer');

dotenv.config();
const app = express();
app.use(express.json());
const port = 3000;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const genModel = genAI.getGenerativeModel({ model: 'models/gemini-2.0-flash' });
const upload = multer({ dest: 'uploads/' });

app.listen(port, () => {
    console.log(`Server is running on port ${port}`)
});

app.post('/generate-text', async (req, res) => {
    try {
        const result = await genModel.generateContent(req.body.prompt);
        const response = await result.response;
        res.json({ output: response.text() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/generate-from-image', upload.single('image'), async (req, res) => {
    const prompt = req.body.prompt || 'Describe the image'
    const image = imageGenerativePart(req.file.path);
    try {
        const result = await genModel.generateContent([prompt, image]);
        const response = await result.response;
        res.json({ output: response.text() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    } finally {
        fs.unlinkSync(req.file.path);
    }
});

function imageGenerativePart(imagePath) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(imagePath)).toString('base64'),
            mimeType: 'image/jpeg',
        },
    };
}

app.post('/generate-from-document', upload.single('document'), async (req, res) => {
    const document = documentGenerativePart(req.file.path, req.file.mimetype);
    console.log(document);

    try {
        const result = await genModel.generateContent(['Describe the document', document]);
        const response = await result.response;
        res.json({ output: response.text() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    } finally {
        fs.unlinkSync(req.file.path);
    }
});

function documentGenerativePart(filePath, mimeType) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(filePath)).toString('base64'),
            mimeType: mimeType,
        },
    };
}

app.post('/generate-from-audio', upload.single('audio'), async(req, res) => {
    const audioBuffer = fs.readFileSync(req.file.path);
    const base64audio = audioBuffer.toString('base64');
    const audioPart = {
        inlineData: {
            data: base64audio,
            mimeType: req.file.mimetype
        }
    };
try {
        const result = await genModel.generateContent(['Transcribe or analyze the following audio', audioPart]);
        const response = await result.response;
        res.json({ output: response.text()});
    } catch (error){
        res.status(500).json({ error: error.message });
    } finally {
        fs.unlinkSync(req.file.path);
    }
    
})