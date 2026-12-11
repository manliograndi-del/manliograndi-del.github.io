/* Sottomenù dei prodotti (Manlio 11/12/2026): scelta la pillola Claude, ChatGPT, Gemini o Copilot in «Modelli +»,
   sotto compare una fila di sottovoci, SOLO per i prodotti che hanno notizie in quel momento, col numero accanto.
   Una sottovoce filtra le notizie del marchio a quel prodotto. Le parole si cercano nel titolo della notizia e nei titoli dei suoi articoli.
   [chiave, nome sulla pillola, parole, pagina ufficiale, novità/changelog ('' se non c'è)]
   Manlio 11/12 17:44: niente «Generali» e niente famiglie di modelli principali (Opus/Sonnet/Haiku, Mythos/Fable, GPT-6/5, Gemini 4, MAI): quelle sono il marchio stesso, stanno in «Tutto».
   Mappa completa dei prodotti: aigregatore/prodotti-quattro-grandi/index.html */
window.PRODOTTI = {
  anthropic: [
    ['anthropic-code', 'Claude Code', /claude code/i, 'https://claude.com/product/claude-code', 'https://code.claude.com/docs/en/changelog'],
    ['anthropic-cowork', 'Cowork', /cowork/i, 'https://claude.com/product/cowork', ''],
    ['anthropic-duet', 'Duet', /\bduet\b/i, 'https://claude.com/product/claude-duet', ''],
    ['anthropic-design', 'Design', /claude design/i, 'https://claude.com/product/design', ''],
    ['anthropic-science', 'Science', /claude science|claude (for|per) (life sciences|le scienze)/i, 'https://claude.com/product/claude-science', ''],
    ['anthropic-chrome', 'Claude in Chrome', /claude (in|per|for) chrome/i, 'https://claude.com/claude-in-chrome', ''],
    ['anthropic-tag', 'Tag (Slack)', /claude tag|@claude/i, 'https://claude.com/product/tag', ''],
    ['anthropic-ship', 'Ship', /claude ship/i, 'https://claude.com/product/claude-ship', ''],
    ['anthropic-security', 'Security', /claude security|code security/i, 'https://claude.com/product/claude-security', ''],
    ['anthropic-mestieri', 'Per mestieri', /claude (for|per) (financ|finanz|legal|legge|health|sanit|educa|teach|insegnant|small business|piccole|nonprofit|government|creative)/i, 'https://claude.com/solutions/financial-services', ''],
    ['anthropic-api', 'API e agenti', /managed agents|claude platform|claude api|\bapi\b/i, 'https://claude.com/platform/api', 'https://platform.claude.com/docs/en/release-notes/overview']
  ],
  openai: [
    ['openai-codex', 'Codex', /codex/i, 'https://chatgpt.com/codex/', 'https://developers.openai.com/codex/changelog'],
    ['openai-work', 'ChatGPT Work', /chatgpt work|modalità work|work mode/i, 'https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex', ''],
    ['openai-dots', 'Dots', /\bdots\b/i, 'https://chatgpt.com/features/dots', ''],
    ['openai-img', 'Immagini', /chatgpt images|gpt-?image|immagin/i, 'https://chatgpt.com/', ''],
    ['openai-voce', 'Voce', /gpt-?live|realtime|\bvoice\b|vocal/i, 'https://chatgpt.com/?mode=voice', ''],
    ['openai-health', 'Health', /chatgpt health|salute|sanità|medic|clinic/i, 'https://openai.com/index/introducing-chatgpt-health/', ''],
    ['openai-scienza', 'Scienza (Rosalind, Prism)', /rosalind|\bprism\b|for science/i, 'https://openai.com/index/introducing-gpt-rosalind/', ''],
    ['openai-shop', 'Shopping e pagamenti', /shopping|acquist|wallet|pagament|checkout/i, 'https://openai.com/products/release-notes/', ''],
    ['openai-oss', 'Modelli aperti', /gpt-?oss|open.weight|pesi aperti/i, 'https://openai.com/index/introducing-gpt-oss/', ''],
    ['openai-device', 'Dispositivo', /dispositiv|\bdevice\b|hardware|jony ive/i, 'https://openai.com/', ''],
    ['openai-sora', 'Sora (chiuso)', /\bsora\b/i, 'https://openai.com/sora/', ''],
    ['openai-atlas', 'Atlas (chiuso)', /\batlas\b/i, 'https://openai.com/products/release-notes/', '']
  ],
  google: [
    ['google-nano', 'Nano Banana', /nano banana/i, 'https://deepmind.google/models/nano-banana/', ''],
    ['google-veo', 'Veo e Omni', /\bveo\b|\bomni\b/i, 'https://deepmind.google/models/gemini-omni/', ''],
    ['google-flow', 'Flow', /\bflow\b(?! music)/i, 'https://labs.google/flow/about', ''],
    ['google-musica', 'Musica (Lyria)', /lyria|flow music|producerai/i, 'https://deepmind.google/models/lyria/', ''],
    ['google-notebook', 'Gemini Notebook', /notebooklm|gemini notebook/i, 'https://notebook.google.com/', 'https://blog.google/innovation-and-ai/products/gemini-notebook/'],
    ['google-antigravity', 'Antigravity', /antigravity/i, 'https://antigravity.google/', 'https://antigravity.google/changelog'],
    ['google-jules', 'Jules (chiude)', /\bjules\b/i, 'https://jules.google.com/', 'https://jules.google/docs/changelog/'],
    ['google-cli', 'Gemini CLI', /gemini cli/i, 'https://geminicli.com/', ''],
    ['google-studio', 'AI Studio', /ai studio/i, 'https://aistudio.google.com/', 'https://ai.google.dev/gemini-api/docs/changelog'],
    ['google-gemma', 'Gemma', /\bgemma\b/i, 'https://deepmind.google/models/gemma/', ''],
    ['google-transcribe', 'Transcribe', /transcribe|trascri/i, 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-transcribe-1/', ''],
    ['google-spark', 'Spark', /gemini spark|\bspark\b/i, 'https://blog.google/innovation-and-ai/products/gemini-app/next-evolution-gemini-app/', ''],
    ['google-search', 'Ricerca (AI Mode)', /ai mode|modalità ai|ai overview|search live/i, 'https://www.google.com/search?udm=50', ''],
    ['google-chrome', 'Gemini in Chrome', /chrome/i, 'https://www.google.com/chrome/ai-innovations/', ''],
    ['google-genie', 'Genie (mondi)', /\bgenie\b/i, 'https://deepmind.google/models/genie/', ''],
    ['google-robot', 'Robotica', /robot/i, 'https://deepmind.google/models/gemini-robotics/', ''],
    ['google-scienza', 'Scienza (AlphaFold…)', /alphafold|alphagenome|alphaevolve|alphaearth|weathernext|co-scientist|isomorphic/i, 'https://deepmind.google/science/alphafold/', 'https://deepmind.google/blog/'],
    ['google-labs', 'Labs (Stitch, Pomelli…)', /google labs|\bstitch\b|pomelli|\bopal\b|mixboard|whisk/i, 'https://labs.google/', 'https://blog.google/innovation-and-ai/models-and-research/google-labs/'],
    ['google-tpu', 'Chip TPU', /\btpu\b|ironwood/i, 'https://cloud.google.com/tpu', '']
  ],
  microsoft: [
    ['microsoft-m365', 'Office (365)', /microsoft 365|\bm365\b|\boffice\b|\bword\b|excel|powerpoint|outlook|\bteams\b/i, 'https://www.microsoft.com/en-us/microsoft-copilot', 'https://learn.microsoft.com/en-us/copilot/microsoft-365/release-notes'],
    ['microsoft-cowork', 'Copilot Cowork', /cowork/i, 'https://www.microsoft.com/en-us/copilot/features/cowork', ''],
    ['microsoft-github', 'GitHub Copilot', /github/i, 'https://github.com/features/copilot', 'https://github.blog/changelog/label/copilot/'],
    ['microsoft-studio', 'Agenti e Copilot Studio', /copilot studio|agent builder|autopilot|\bagent/i, 'https://www.microsoft.com/en-us/copilot/products/copilot-studio', ''],
    ['microsoft-windows', 'Windows', /windows/i, 'https://copilot.com/download', ''],
    ['microsoft-foundry', 'Azure e Foundry', /azure|foundry/i, 'https://ai.azure.com/', ''],
    ['microsoft-sicurezza', 'Security Copilot', /security copilot|sicurezza informatica|cyber/i, 'https://learn.microsoft.com/en-us/copilot/security/', ''],
    ['microsoft-dragon', 'Dragon (sanità)', /dragon/i, 'https://learn.microsoft.com/en-us/industry/healthcare/dragon-copilot/', '']
  ]
};
