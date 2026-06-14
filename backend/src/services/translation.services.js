import axios from "axios";

const translateText = async (text, targetLanguage = "hi") => {
    if (!text || !text.trim()) return "";
    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(text)}`;
        const response = await axios.get(url);
        if (response.data && response.data[0]) {
            return response.data[0].map(item => item[0]).join("");
        }
        return text;
    } catch (err) {
        console.error("Translation API error:", err.message);
        return text;
    }
};

export default translateText;