# NeuralLab · каталог моделей / model catalogue

Срез от 16 декабря 2026 года. Ссылки проверены 21 декабря 2026 года. В наборе 34 конфигурации 15 разработчиков, в том числе две версии DeepSeek и две точности NVIDIA. Это весь датированный выпуск LiveBench 2.0 и лишь часть мирового рынка. В него могут входить версии, которые производитель уже заменил.

Snapshot dated 16 December 2026. Links checked on 21 December 2026. The 34 configurations from 15 developers include two DeepSeek releases and two NVIDIA precision settings. This is the entire dated LiveBench 2.0 release and a subset of the market. Some tested releases may have been superseded.

## Происхождение данных / provenance

[LiveBench 2.0](https://livebench.ai/) publishes results under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). NeuralLab imported the seven numerical columns, calculated weighted results, translated labels, and added original commentary. Model names and reasoning effort follow the LiveBench display names and settings. Model specifications come from their publishers.

- [Исходные баллы / scores](https://livebench.ai/data/20261216/table.csv)
- [Веса / weights](https://livebench.ai/data/20261216/categories.json)
- [Условия / release notes](https://livebench.ai/data/20261216/notes.json)
- [Методика / methodology](https://github.com/LiveBench/LiveBench)
- [Схема сравнения / data used by the app](./models.json)

## Расчёт

В файле models.json поле id совпадает с ключом model в CSV. Каждая оценка scores берётся из одноимённого столбца. По одному прогону на раздел. В случае технического сбоя организатор даёт ещё одну попытку, при повторном сбое выставляет 0. В Browser модели без поддержки скриншотов также получают 0. Большинство моделей запущены с максимальной доступной глубиной рассуждения, указанной в effort. Для Claude Fable 5.2 организатор выбрал xhigh по результатам предыдущего выпуска. В декабре изменились задания по коду и проверка дизайна. Сравнение этих двух оценок с прошлыми выпусками некорректно.

Итог score равен средневзвешенному из опубликованных чисел. Балл округлён до одной десятой, середина округляется вверх. В этом выпуске нет пропусков. Знаменатель равен 9. У всех категорий шкала от 0 до 100. Разница в десятых долях не свидетельствует о статистически значимом преимуществе.

## Calculation

Each id matches the model column of the source CSV. Each scores field comes directly from the column with the same name. LiveBench ran each suite once. If a technical failure persisted after a retry, the task scored zero. Models unable to process screenshots receive zero in Browser. The effort field records the highest available setting except for Claude Fable 5.2, where the organisers chose xhigh based on the previous release. Coding and design changed in December, so their scores are not comparable to earlier releases.

The score is calculated from the published component values on a 0–100 scale and rounded half up to one decimal. All values are present in this release. Small gaps do not establish statistically significant differences.

```
score = (2 × long_agentic + reasoning + 1.5 × coding + browser
         + data_analysis + research + 1.5 × design) / 9
```

## Спецификации / specifications

В поле spec находится первичная карточка. Поля detailsUrl и weightsUrl указывают на дополнительные сведения или веса. Контекст — общее окно в токенах. Если источник сообщает только «1M», contextApprox=true обозначает округлённое значение. В некоторых открытых моделях точность уточнена по полям max_position_embeddings или model_max_length в config.json. У отдельных провайдеров лимиты могут быть ниже. Для MiniMax M3.1 Flash взят явно опубликованный пользовательский предел. Поле inputs учитывает текст, изображения, аудио и видео на входе модели, без обёрток для работы с PDF и без дополнительных инструментов. Поле open означает наличие опубликованных весов. Лицензии на них различаются. Для MiniMax M4 на момент проверки разработчик только анонсировал публикацию весов.

The spec field links to each developer's primary reference, with optional detailsUrl and weightsUrl for other specifications and weights. Context is the whole window in tokens. contextApprox flags values published only as “1M”. For some downloadable models, config.json provides an exact max_position_embeddings or model_max_length value. Provider limits may differ. MiniMax M3.1 Flash uses the explicit user-facing limit. Inputs cover text, images, audio and video accepted by the model, excluding file wrappers such as PDF and external tools. Open means published weights with model-specific licence terms. MiniMax M4 weights were listed as forthcoming at the time of review.

| Модель / Model | Разработчик / Developer | Документация / Reference |
| --- | --- | --- |
| Gemini 4 Neon | Google | [Spec](https://aistudio.google.com/docs/models/gemini-4-neon) |
| Claude Fable 5.2 | Anthropic | [Spec](https://platform.claude.com/docs/en/models/fable-5-2/overview) |
| GPT-6.3 Astra | OpenAI | [Spec](https://developers.openai.com/api/docs/models/gpt-6.3-astra) |
| Claude Opus 5.5 | Anthropic | [Spec](https://platform.claude.com/docs/en/models/opus-5-5/overview) |
| Gemini 4 Carbon | Google | [Spec](https://aistudio.google.com/docs/models/gemini-4-carbon) |
| Gemini Helium | Google | [Spec](https://aistudio.google.com/docs/models/gemini-helium) |
| GPT-6.2 Sol | OpenAI | [Spec](https://developers.openai.com/api/docs/models/gpt-6.2-sol) |
| GPT-6.1 Terra | OpenAI | [Spec](https://developers.openai.com/api/docs/models/gpt-6.1-terra) |
| Claude Sonnet 5.5 | Anthropic | [Spec](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) |
| Gemini 4 Hydrogen | Google | [Spec](https://aistudio.google.com/docs/models/gemini-4-hydrogen) |
| DeepSeek V4.1 Flash 1214 | DeepSeek | [Spec](https://api-docs.deepseek.com/updates/) · [Details](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/raw/main/config.json) · [Weights](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) |
| Mistral 5 Flash (Preview) | Mistral AI | [Spec](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview) |
| MiniMax M4 | MiniMax | [Spec](https://platform.minimax.io/docs/guides/text-generation) · [Details](https://platform.minimax.io/docs/guides/text-models-matrix) |
| Qwen4-Max | Alibaba | [Spec](https://www.alibabacloud.com/help/en/model-studio/qwen4-max) |
| Muse Wonder 1.0 | Meta | [Spec](https://dev.meta.ai/docs/choose-a-model) · [Details](https://dev.meta.ai/docs/models) |
| DeepSeek V4.1 Flash 1017 | DeepSeek | [Spec](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017) · [Details](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017/raw/main/config.json) |
| Claude Haiku 5.5 | Anthropic | [Spec](https://platform.claude.com/docs/en/models/haiku-5-5/overview) |
| Kimi K3.1 Pro | Moonshot AI | [Spec](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) |
| Muse Ember 1.1 | Meta | [Spec](https://dev.meta.ai/docs/choose-a-model) · [Details](https://dev.meta.ai/docs/models) |
| GLM-5.4 | Z.AI | [Spec](https://docs.z.ai/guides/llm/glm-5.4) |
| Muse Spark 1.3 | Meta | [Spec](https://dev.meta.ai/docs/choose-a-model) · [Details](https://dev.meta.ai/docs/models) |
| Mistral 5 Nano (Preview) | Mistral AI | [Spec](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) |
| Grok 4.7 | xAI | [Spec](https://docs.grok.com/developers/models/grok-4.7) |
| MiMo V2.6 Pro | Xiaomi | [Spec](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL) · [Details](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL/raw/main/config.json) |
| Inkling 2 Small | Thinking Machines | [Spec](https://huggingface.co/thinkingmachines/Inkling-2-Small) · [Details](https://huggingface.co/thinkingmachines/Inkling-2-Small/raw/main/config.json) |
| MiniMax M3.1 Flash | MiniMax | [Spec](https://huggingface.co/MiniMaxAI/MiniMax-M3.1-Flash) |
| Ergo 1.0 | Amazon | [Spec](https://huggingface.co/Amazon-FMR/Ergo) |
| GLM-5.3 Flash | Z.AI | [Spec](https://docs.z.ai/guides/vlm/glm-5.3-flash) · [Details](https://huggingface.co/zai-org/GLM-5.3-Flash/raw/main/config.json) · [Weights](https://huggingface.co/zai-org/GLM-5.3-Flash) |
| GPT-6 Luna | OpenAI | [Spec](https://developers.openai.com/api/docs/models/gpt-6-luna) |
| Qwen4-35B-A3B | Alibaba | [Spec](https://huggingface.co/Qwen/Qwen4-35B-A3B) |
| Mistral Large 4 1029 | Mistral AI | [Spec](https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B) · [Details](https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B/raw/main/config.json) |
| Inkling 2 Mini | Thinking Machines | [Spec](https://huggingface.co/thinkingmachines/Inkling-2-Mini) · [Details](https://huggingface.co/thinkingmachines/Inkling-2-Mini/raw/main/config.json) |
| Nemotron 3.5 Super VL (BF16) | NVIDIA | [Spec](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16) |
| Nemotron 3.5 Super VL (NVFP4) | NVIDIA | [Spec](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-NVFP4) |

## Обновление / refresh

При обновлении используйте один выпуск. Проверьте столбцы, веса, правила исключения отсутствующих оценок и настройки моделей. Обновите ссылки, даты, документацию и связанные записи PostgreSQL согласованно. При экспорте сохраните атрибуцию LiveBench и ссылку на лицензию.

Use a single release for each update. Verify columns, weights, missing-data rules and model settings. Update dates, links, documentation and related PostgreSQL records together. Preserve LiveBench attribution and the licence link in exports.

Исходные файлы выпуска / SHA-256 of source files

```
c1e2f058a0b3d4352cad40e58ebfd33252b833e31a7d3899240711a6e282fe55  table.csv
b5366a69719445fa91e970de6f248c666115bbc5d8b8d134f33bb5fcc399a7ce  categories.json
1589923cbd2d25caef3f19158a70417645a080ed0a631707c3b65f0e61811694  notes.json
```

## Проверка / verification

Из корня проекта после установки зависимостей запустите команду ниже. Проверка создаёт временную базу PostgreSQL в оперативной памяти, загружает наблюдения и сверяет рассчитанные SQL баллы и места для всех моделей. Для сверки каждого балла и веса с датированным выпуском LiveBench добавьте флаг `--online`.

Run this command from the project root after installing dependencies. It checks SQL scores and ranks in a temporary in-memory PostgreSQL database. The optional `--online` flag additionally verifies every observation and weight against the dated LiveBench release.

```sh
node research/verify.mjs --online
```
