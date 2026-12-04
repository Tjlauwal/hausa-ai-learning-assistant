
export default async (request) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers
    });
  }

  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Only POST requests are allowed." }),
      { status: 405, headers }
    );
  }

  try {
    const apiKey = process.env.AI_API_KEY;
    
    const apiUrl =
      process.env.AI_API_URL ||
      "https://api.openai.com/v1/chat/completions";
    const model =
      process.env.AI_MODEL || "gpt-4o-mini";

    if (!apiKey) {
      throw new Error("AI_API_KEY is missing in Netlify.");
    }

    const body = await request.json();

    const question = String(
      body.question || body.prompt || body.message || ""
    ).trim();

    const subject = String(body.subject || "General Studies");
    const schoolLevel = String(
      body.schoolLevel || body.school_level || "Secondary School"
    );
    const language = String(
      body.language || body.responseLanguage || "English"
    );

    if (!question) {
      return new Response(
        JSON.stringify({ error: "Please enter a question." }),
        { status: 400, headers }
      );
    }

    const systemPrompt = `
You are Hausa AI Learning Assistant,
an educational tutor for Nigerian students.

School level: ${schoolLevel}
Subject: ${subject}
Response language: ${language}

Your responsibilities:
1. Give accurate educational explanations.
2. Use language appropriate for secondary school students.
3. Explain difficult concepts step by step.
4. Give examples where useful.
5. Support both English and Hausa.
6. When Hausa is selected, respond in clear,
   understandable Hausa.
7. Encourage learning and independent thinking.
8. Do not invent facts.
9. Format answers clearly with headings when useful.
`;

    const aiResponse = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: question
          }
        ],
        temperature: 0.4
      })
    });

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      console.error("OpenAI error:", result);

      return new Response(
        JSON.stringify({
          error: result.error?.message ||
            "The AI provider rejected the request."
        }),
        {
          status: aiResponse.status,
          headers
        }
      );
    }

    const answer =
      result.choices?.[0]?.message?.content;

    if (!answer) {
      throw new Error("The AI returned an empty answer.");
    }

    return new Response(
      JSON.stringify({ answer }),
      {
        status: 200,
        headers
      }
    );

  } catch (error) {
    console.error("Tutor function error:", error);

    return new Response(
      JSON.stringify({
        error: error.message || "AI service failed."
      }),
      {
        status: 500,
        headers
      }
    );
  }
};

