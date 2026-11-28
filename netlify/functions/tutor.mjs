
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

const allowedSubjects = [
  "Mathematics",
  "English",
  "Basic Science",
  "Basic Technology",
  "Computer Studies",
  "Computer Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Civic Education",
  "Social Studies",
  "Agricultural Science",
  "Economics",
  "Government",
  "Geography",
  "Hausa",
  "Islamic Studies",
  "Other"
];

export default async (request) => {
  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed." }),
      { status: 405, headers }
    );
  }

  try {
    const { question, level, subject, language } =
      await request.json();

    if (
      typeof question !== "string" ||
      question.trim().length < 1 ||
      question.length > 1200
    ) {
      return new Response(
        JSON.stringify({ error: "Please enter a valid question." }),
        { status: 400, headers }
      );
    }

    if (!["JSS", "SSS"].includes(level)) {
      return new Response(
        JSON.stringify({ error: "Invalid school level." }),
        { status: 400, headers }
      );
    }

    if (!allowedSubjects.includes(subject)) {
      return new Response(
        JSON.stringify({ error: "Invalid subject." }),
        { status: 400, headers }
      );
    }

    if (!["en", "ha"].includes(language)) {
      return new Response(
        JSON.stringify({ error: "Invalid language." }),
        { status: 400, headers }
      );
    }

    const apiKey = process.env.AI_API_KEY;
    const apiUrl = process.env.AI_API_URL;
    const model = process.env.AI_MODEL;

    if (!apiKey || !apiUrl || !model) {
      return new Response(
        JSON.stringify({
          error: "AI service is not configured yet."
        }),
        { status: 503, headers }
      );
    }

    const systemPrompt = `
You are Hausa AI Learning Assistant.

Your role is to help Nigerian secondary school students
understand their school subjects.

School level: ${level}
Subject: ${subject}

Respond in ${
      language === "ha" ? "clear Hausa language" : "clear English"
    }.

Teaching instructions:
1. Explain concepts in simple language.
2. Give practical examples.
3. Break difficult topics into smaller steps.
4. Encourage students to think independently.
5. Provide exercises when appropriate.
6. Be accurate and educational.
7. Be respectful and patient.
8. Never request passwords or private personal information.
9. If you are unsure of an answer, say so honestly.
`;

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: question.trim() }
        ],
        temperature: 0.4,
        max_tokens: 700
      })
    });

    if (!response.ok) {
      console.error("AI provider error:", response.status);

      return new Response(
        JSON.stringify({
          error: "The AI service could not respond. Please try again."
        }),
        { status: 502, headers }
      );
    }

    const result = await response.json();
    const answer = result.choices?.[0]?.message?.content;

    if (!answer) {
      throw new Error("Empty AI response");
    }

    return new Response(
      JSON.stringify({ answer }),
      { status: 200, headers }
    );

  } catch (error) {
    console.error("Tutor function error:", error);

    return new Response(
      JSON.stringify({
        error: "Something went wrong. Please try again."
      }),
      { status: 500, headers }
    );
  }
};
