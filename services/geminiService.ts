import { GoogleGenAI, Type } from "@google/genai";

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = (reader.result as string).split(',')[1];
      if (result) {
        resolve(result);
      } else {
        reject(new Error("Failed to convert file to base64"));
      }
    };
    reader.onerror = error => reject(error);
  });
};


const PROMPT = `You are an expert AI assistant for Adobe Stock contributors. Your task is to analyze an image and generate an optimal title and a set of keywords (tags) for it.

Analyze the provided image and generate a JSON object with two keys: "title" and "tags".

Constraints for the output:
1.  **title**:
    - A descriptive and engaging title for the image.
    - Maximum 200 characters.
    - It MUST accurately describe the main subject and scene.
    - If possible, include alternative or closely related keywords for the main subjects. For example, if the image shows granola, you could also mention 'oatmeal' or 'muesli' in the title to broaden searchability.
2.  **tags**:
    - A comma-separated string of keywords.
    - Generate a maximum of 49 keywords.
    - Each keyword MUST be 1 or 2 words long. Three-word keywords are strictly forbidden.
    - The keywords must be highly relevant to the image's content, theme, style, and potential concepts.

Provide ONLY the JSON object in your response.`;

export async function generateContentForImage(file: File): Promise<{ title: string, tags: string }> {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const base64Data = await fileToBase64(file);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { inlineData: { mimeType: file.type, data: base64Data } },
        { text: PROMPT }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'A descriptive title for the image, max 200 characters.'
          },
          tags: {
            type: Type.STRING,
            description: 'A comma-separated string of up to 49 keywords, each 1-2 words long.'
          }
        },
        required: ['title', 'tags']
      }
    }
  });

  try {
    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    return {
      title: result.title || 'No title generated.',
      tags: result.tags || 'No tags generated.'
    };
  } catch (e) {
    console.error("Failed to parse Gemini response:", response.text);
    throw new Error("Could not parse the AI's response. Please try again.");
  }
}

export async function refineContentWithContext(
  file: File,
  currentTitle: string,
  currentTags: string,
  context: string,
): Promise<{ title: string; tags: string }> {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await fileToBase64(file);

  const REFINE_PROMPT = `You are an expert AI assistant for Adobe Stock contributors. Your task is to revise an image title and its tags based on user feedback.

Analyze the provided image and the user's feedback.

Current Title: "${currentTitle}"
Current Tags: "${currentTags}"

User Feedback: "${context}"

Based on the feedback, regenerate the title and tags. Incorporate the user's feedback while ensuring the metadata remains accurate to the image.

Follow the original constraints:
1.  **title**: Max 200 characters, descriptive.
2.  **tags**: Max 49 comma-separated keywords, each 1-2 words long.

Provide ONLY a JSON object with two keys: "title" and "tags".`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { inlineData: { mimeType: file.type, data: base64Data } },
        { text: REFINE_PROMPT },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'The revised descriptive title for the image, max 200 characters.',
          },
          tags: {
            type: Type.STRING,
            description: 'The revised comma-separated string of up to 49 keywords, each 1-2 words long.',
          },
        },
        required: ['title', 'tags'],
      },
    },
  });
  
  try {
    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    return {
      title: result.title || currentTitle,
      tags: result.tags || currentTags,
    };
  } catch (e) {
    console.error("Failed to parse Gemini response for content revision:", response.text);
    throw new Error("Could not parse the AI's response for content revision.");
  }
}

export async function regenerateTitle(
  file: File,
  currentTitle: string,
  currentTags: string,
  mode: 'add' | 'remove',
  words: string
): Promise<{ title: string; tags: string }> {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await fileToBase64(file);

  let promptAction;
  if (mode === 'add') {
    promptAction = `Revise the title to cleverly incorporate the following concepts: "${words}".`;
  } else { // mode === 'remove'
    promptAction = `The user has indicated that the following concepts are incorrect for the image. Revise the title AND the tags to remove any mention or implication of: "${words}".`;
  }

  const REVISE_PROMPT = `You are an expert AI assistant for Adobe Stock contributors. Your task is to revise an image title and tags based on user feedback.
  
Analyze the provided image and the user's feedback.

Current Title: "${currentTitle}"
Current Tags: "${currentTags}"

User Feedback: ${promptAction}

Constraints for the new title and tags:
1.  **title**: Max 200 characters. Must remain descriptive and accurate.
2.  **tags**: Max 49 keywords. Each 1-2 words. Must be relevant.
3.  The revision must directly address the user's feedback.

Provide ONLY a JSON object with two keys: "title" and "tags".`;


  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { inlineData: { mimeType: file.type, data: base64Data } },
        { text: REVISE_PROMPT }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'The revised descriptive title for the image, max 200 characters.'
          },
          tags: {
             type: Type.STRING,
            description: 'The revised comma-separated string of up to 49 keywords, each 1-2 words long.'
          }
        },
        required: ['title', 'tags']
      }
    }
  });
  
  try {
    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    if (!result.title || !result.tags) {
        throw new Error("AI did not return a valid title and tags.");
    }
    return {
      title: result.title,
      tags: result.tags,
    };
  } catch (e) {
    console.error("Failed to parse Gemini response for title revision:", response.text);
    throw new Error("Could not parse the AI's response for title revision.");
  }
}