---
trigger: någon svarar i en diskussion som mottagaren startat eller följer (2026-12-25). Avstängt tills forum_svar står i EMAIL_AUTOMATIK
layout: fullt
subject_options:
  - "{{amne}}"
preheader: "{{utdrag}}"
from: "Svallas forum <hej@mail.svalla.se>"
---

:::svar
{{initial}}
{{namn}}
{{vad}}
{{rubrik}}
{{utdrag}}
:::

:::knapp
[Läs svaret]({{lank}})
:::
