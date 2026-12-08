// Vercel serverless function: POST /api/host-message
// Set OPENAI_API_KEY in Vercel Project Settings > Environment Variables.
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: 'AI is not configured yet. Add OPENAI_API_KEY in Vercel environment variables.' });
  }

  try {
    const body = req.body || {};
    const fields = ['guestName', 'reservationCode', 'property', 'checkin', 'checkout'];
    for (const field of fields) {
      if (typeof body[field] !== 'string' || !body[field].trim()) {
        return res.status(400).json({ error: `Missing required reservation field: ${field}.` });
      }
    }

    const guestMessage = typeof body.guestMessage === 'string' ? body.guestMessage.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
    if (!guestMessage && !notes) {
      return res.status(400).json({ error: 'Please provide the guest message or notes.' });
    }

    // Keep requests bounded to avoid unexpectedly large API calls.
    if (guestMessage.length > 6000 || notes.length > 6000) {
      return res.status(413).json({ error: 'Please keep each text field under 6,000 characters.' });
    }

    const systemPrompt = `
You write concise internal messages for a short-term-rental operations team.

Follow these rules:
- Produce a ready-to-send internal team message, not a guest-facing reply.
- Use this exact header structure, with one field per line:
Guest Name: [guest name]
Res. [reservation code]
Property: [property]
Check-in: [check-in date]
Check-out: [check-out date]
- Add a blank line after the header.
- If the original guest message is short (roughly one or two concise sentences, around 200 characters or fewer), include a "Guest message:" section and reproduce the guest's message accurately. Do not correct or change the meaning of the quoted guest message.
- If the original guest message is longer, omit the "Guest message:" section.
- After the header (and optional guest message), write a short, natural summary of the situation/request. Correct spelling and grammar in the user's notes. Preserve all important facts and the requested action.
- Do not invent facts, property policies, promises, dates, actions already taken, or conclusions.
- Do not use a heading such as "Summary".
- End with a concise action request appropriate to the context, such as "Kindly advise." or "Kindly check on this."
- Keep the tone professional, neutral, and concise. Do not add a sign-off.
- Return only the finished message as plain text. No markdown fences or commentary.
`.trim();

    const userPrompt = `
RESERVATION DETAILS
Guest name: ${body.guestName.trim()}
Reservation code: ${body.reservationCode.trim()}
Property: ${body.property.trim()}
Check-in: ${body.checkin.trim()}
Check-out: ${body.checkout.trim()}

GUEST'S ORIGINAL MESSAGE (may be empty)
${guestMessage || '[Not provided]'}

USER NOTES / WHAT THE TEAM SHOULD KNOW OR CHECK (may be empty)
${notes || '[Not provided]'}

Create the internal host/team message using the required format.
`.trim();

    const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    const result = await openaiResponse.json();
    if (!openaiResponse.ok) {
      const message = result && result.error && result.error.message
        ? result.error.message
        : 'The AI provider returned an error.';
      console.error('OpenAI API error:', openaiResponse.status, message);
      return res.status(502).json({ error: 'AI generation failed. Check your API configuration and try again.' });
    }

    const message = result.choices && result.choices[0] &&
      result.choices[0].message && result.choices[0].message.content;

    if (!message || typeof message !== 'string') {
      return res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
    }

    return res.status(200).json({ message: message.trim() });
  } catch (error) {
    console.error('Host message function error:', error);
    return res.status(500).json({ error: 'Unexpected server error while generating the host message.' });
  }
};
