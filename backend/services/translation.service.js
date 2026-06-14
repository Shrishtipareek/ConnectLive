import axios from "axios";

const translateText = async (text, targetLanguage = "hi") => {
    try {
        const response = await axios.post(
            "https://libretranslate.de/translate",
            {
                q: text,
                source: "auto",
                target: targetLanguage,
                format: "text"
            },
            {
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

        return response.data.translatedText;
    } catch (err) {
        console.log(err.message);
        return text;
    }
};

export default translateText;