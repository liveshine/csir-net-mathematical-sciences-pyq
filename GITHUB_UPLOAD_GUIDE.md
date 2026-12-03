# Create the GitHub repository from Android

The prepared repository is intended to be uploaded to a **new private repository** because it contains exam-paper scans/crops and extracted question content.

1. Open <https://github.com/new> while signed in.
2. Repository name: `csir-net-mathematical-sciences-pyq`.
3. Choose **Private**. Do not initialize it with a README or license; this ZIP already has those project files.
4. Create the repository.
5. Extract `CSIR-NET-MATHS-WEBSITE-REPOSITORY.zip` in Android Files.
6. Open the empty repository in a mobile browser. Use **Add file → Upload files**. Select the extracted project files/folders. If Android's picker cannot select folders, switch the browser to Desktop site and select the extracted files in batches. Keep the folder paths as they are.
7. Commit the upload to `main`.
8. In Gemini / Google AI Studio, connect or import this GitHub repository and paste the instructions in `GEMINI_HANDOFF_PROMPT.md`.

Do not upload only the ZIP archive as `main`'s sole file. Gemini needs to see the extracted project tree (`src/`, `public/`, `database/`, `docs/`, etc.).
