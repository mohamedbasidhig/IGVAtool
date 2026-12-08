# NexusClean PRO v3.0

A static web app with two workflows:
- Reservation Formatter (existing tab-delimited Excel / Google Sheets formatter)
- Host Message (AI-assisted internal message generator with editable output)

## Project files

```text
nexusclean-v3/
├── index.html
├── api/
│   └── host-message.js
└── README.md
```

## Deploy to Vercel

1. Create a GitHub repository and add these files, preserving the `api` folder.
2. In Vercel, choose **Add New → Project**, then import the GitHub repository.
3. For this plain HTML project, choose **Other** as the framework preset. No build command is required.
4. Deploy the project.
5. In Vercel, open **Project → Settings → Environment Variables**.
6. Add:
   - `OPENAI_API_KEY` = your secret OpenAI API key
   - `OPENAI_MODEL` = `gpt-4.1-mini` (optional; this is the default if omitted)
7. Redeploy after adding the environment variables.

The site itself is static. Vercel serves `index.html`, while the AI request is handled by the serverless function at `/api/host-message`.

## Important security notes

- Never paste your OpenAI API key into `index.html` or commit it to GitHub.
- Keep the API key only in Vercel Environment Variables.
- The AI endpoint can incur API charges when used. Monitor usage and set suitable spending limits in your API account.
- If this is an internal tool, consider enabling Vercel Deployment Protection or adding access control before sharing the URL publicly. The API endpoint is otherwise reachable by anyone who can access the deployed site.
- The AI-generated message is a draft. Review it before copying or sending.

## Local preview

You can open `index.html` directly to test the existing Reservation Formatter. The AI Host Message feature requires the Vercel function and will not work from a `file://` URL. To test the full application locally, use the Vercel CLI (`vercel dev`) after installing it and configuring environment variables.
