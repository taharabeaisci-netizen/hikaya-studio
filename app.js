const form = document.querySelector("#story-form");
const ideaInput = document.querySelector("#idea");
const audienceInput = document.querySelector("#audience");
const lengthInput = document.querySelector("#length");
const apiKeyInput = document.querySelector("#api-key");
const modelInput = document.querySelector("#model");
const generateButton = document.querySelector("#generate");
const buttonLabel = document.querySelector(".button-label");
const errorMessage = document.querySelector("#error");
const result = document.querySelector("#result");
const emptyState = document.querySelector("#empty-state");
const copyButton = document.querySelector("#copy");

function makePrompt({ idea, audience, length }) {
  return `أنت مساعد متخصص في كتابة حكايات عربية أصلية لمقاطع يوتيوب وإنستغرام.

أنشئ محتوى كاملًا وفق الآتي:
- الفكرة أو العبرة: ${idea}
- الجمهور: ${audience}
- المدة المستهدفة: ${length}
- اللغة: عربية واضحة وسليمة، بأسلوب قصصي مشوق ومناسب للعائلة.
- اكتب حكاية أصلية، ولا تنقل نصًا أو شخصية محمية بحقوق النشر.
- قسّم نسخة يوتيوب إلى مشاهد، واكتب مدة تقريبية لكل مشهد والتعليق الصوتي ووصفًا بصريًا يصلح للموشن جرافيك.
- اكتب نسخة مختصرة مستقلة مناسبة لـ Instagram Reels وYouTube Shorts.
- اقترح عنوانًا، وجملة افتتاحية جاذبة، ووصفًا قصيرًا ووسومًا مناسبة.
- لا تقترح موسيقى أو تضفها.
- اعرض النتيجة للمراجعة فقط؛ لا تدّعِ أنك أنشأت صورًا أو صوتًا أو فيديو، ولا تدّعِ النشر.

استخدم عناوين واضحة باللغة العربية.`;
}

function getErrorText(payload, status) {
  const providerMessage = payload?.error?.message;

  if (status === 400 || status === 401 || status === 403) {
    return `تعذر قبول الطلب أو المفتاح. تحقق من مفتاح Gemini واسم النموذج. التفاصيل: ${providerMessage || `HTTP ${status}`}`;
  }
  if (status === 429) {
    return `وصلت إلى حد الاستخدام الحالي للمزوّد. انتظر قليلًا أو تحقق من حصتك المجانية. التفاصيل: ${providerMessage || "HTTP 429"}`;
  }
  return providerMessage || `تعذر إنشاء الحكاية (HTTP ${status}). حاول مرة أخرى.`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  errorMessage.textContent = "";

  const idea = ideaInput.value.trim();
  const apiKey = apiKeyInput.value.trim();
  const model = modelInput.value.trim();

  if (!idea) {
    ideaInput.focus();
    return;
  }
  if (!apiKey) {
    errorMessage.textContent = "أدخل مفتاح Gemini API أولًا.";
    errorMessage.hidden = false;
    apiKeyInput.focus();
    return;
  }
  if (!model) {
    errorMessage.textContent = "أدخل اسم نموذج Gemini.";
    errorMessage.hidden = false;
    modelInput.focus();
    return;
  }

  generateButton.disabled = true;
  buttonLabel.textContent = "جارٍ إعداد حكايتك...";

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: makePrompt({ idea, audience: audienceInput.value, length: lengthInput.value }) }],
            },
          ],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 4096,
          },
        }),
      },
    );

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(getErrorText(payload, response.status));
    }

    const generatedText = payload?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!generatedText) {
      throw new Error("استجاب المزوّد من دون نص. جرّب مرة أخرى أو اختر نموذجًا آخر.");
    }

    result.textContent = generatedText;
    result.hidden = false;
    emptyState.hidden = true;
    copyButton.disabled = false;
    document.querySelector("#result-title").textContent = "حكايتك جاهزة للمراجعة";
  } catch (error) {
    errorMessage.textContent = error instanceof TypeError
      ? "تعذر الاتصال بالمزوّد. تحقق من اتصال الإنترنت ثم أعد المحاولة."
      : error.message;
    errorMessage.hidden = false;
  } finally {
    generateButton.disabled = false;
    buttonLabel.textContent = "أنشئ الحكاية";
  }
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(result.textContent);
    copyButton.textContent = "تم النسخ";
    window.setTimeout(() => {
      copyButton.textContent = "نسخ النص";
    }, 1800);
  } catch {
    errorMessage.textContent = "لم يتمكن المتصفح من النسخ. حدّد النص وانسخه يدويًا.";
    errorMessage.hidden = false;
  }
});
