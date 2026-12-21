"use client"

import {useState} from "react"
import {BookOpen, ChevronLeft, ChevronRight, History as HistoryIcon} from "lucide-react"
import {t} from "./content"

const moments = [
  {
    year:1950, by:"Alan Turing",
    name:t("Игра в имитацию", "The imitation game"),
    body:t("Как проверить, умеет ли машина мыслить? Алан Тьюринг предложил наблюдать за поведением. Судья задаёт вопросы письменно, не видит собеседников и пытается различить их по ответам.", "How could we tell if a machine thinks? Alan Turing proposed an experiment in behaviour. A judge sends written questions to unseen participants and tries to distinguish them from their replies."),
    insight:t("Это проверка поведения в разговоре. По её результату нельзя установить наличие сознания.", "The game tests conversational behaviour. Its outcome alone cannot establish consciousness."),
    source:"https://doi.org/10.1093/mind/LIX.236.433"
  },
  {
    year:1956,by:"Dartmouth College",
    name:t("У новой области появляется имя", "A field gets its name"),
    body:t("В заявке на летнюю встречу в Дартмуте Джон Маккарти и его коллеги использовали выражение «искусственный интеллект». Авторы перечислили задачи, среди которых обучение, работа с языком и поиск абстракций.", "John McCarthy and colleagues used the term “artificial intelligence” in a proposal for a summer research meeting at Dartmouth. Their agenda included learning, language and the formation of abstractions."),
    insight:t("Предложение написали в 1955 году. Сама встреча состоялась следующим летом.", "The proposal was written in 1955. The workshop took place the following summer."),
    source:"https://www-formal.stanford.edu/jmc/history/dartmouth/dartmouth.html"
  },
  {
    year:1958,by:"Frank Rosenblatt",
    name:t("Перцептрон", "The perceptron"),
    body:t("Фрэнк Розенблатт опубликовал описание перцептрона. В этой модели распознавания сигналов связи можно менять под действием примеров. Так опыт влияет на последующие решения.", "Frank Rosenblatt published his description of the perceptron. In this pattern recognition model, connections could change through exposure to examples. Experience could shape later decisions."),
    insight:t("Простейший вариант с одним пороговым выходом делит плоскость признаков прямой.", "The simplest version with a single threshold output divides a two-dimensional feature space with a straight line."),
    source:"https://pubmed.ncbi.nlm.nih.gov/13602029/"
  },
  {
    year:1986,by:"Rumelhart · Hinton · Williams",
    name:t("От ошибки к весам", "Tracing error back to the weights"),
    body:t("Дэвид Румельхарт, Джеффри Хинтон и Рональд Уильямс показали, как с помощью обратного распространения ошибки обучать скрытые слои нейросети. Они могут вырабатывать полезные внутренние представления.", "David Rumelhart, Geoffrey Hinton and Ronald Williams showed how backpropagation could train a network’s hidden layers to develop useful internal representations."),
    insight:t("Вычисления идут назад по сети, чтобы определить, как каждый вес влияет на ошибку.", "A backward pass through the network estimates how each weight affects the error."),
    source:"https://www.nature.com/articles/323533a0"
  },
  {
    year:1997,by:"IBM · Deep Blue",
    name:t("Шахматы против чемпиона", "Taking on a chess champion"),
    body:t("В матче из шести партий Deep Blue победил действующего чемпиона мира Гарри Каспарова. Специализированные процессоры позволяли быстро исследовать множество вариантов игры.", "Deep Blue defeated reigning world champion Garry Kasparov in a six-game match. Specialised processors helped it explore large numbers of possible continuations."),
    insight:t("Поиск по дереву ходов и оценка позиции позволяют решать сложные задачи даже при узкой специализации системы.", "Game tree search and position evaluation can solve difficult problems within a narrow domain."),
    source:"https://www.ibm.com/history/deep-blue"
  },
  {
    year:2012,by:"Krizhevsky · Sutskever · Hinton",
    name:t("AlexNet и миллион изображений", "AlexNet and a million images"),
    body:t("Глубокая свёрточная сеть научилась сортировать изображения по тысяче категорий. Обучение на видеокартах позволило обработать более миллиона подписанных примеров ImageNet.", "A deep convolutional network learned to sort pictures into a thousand categories. Training on GPUs made it possible to process more than a million labelled examples from ImageNet."),
    insight:t("Фильтры первых слоёв реагируют, в частности, на цвет и ориентацию границ.", "Early filters respond to properties such as colour and edge orientation."),
    source:"https://papers.neurips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html"
  },
  {
    year:2016,by:"DeepMind · AlphaGo",
    name:t("Как выбрать ход в го", "Choosing a move in Go"),
    body:t("В статье об AlphaGo авторы рассказали, как соединили поиск по дереву с нейросетями. Одна сеть предлагала перспективные ходы, другая помогала оценивать позиции.", "The AlphaGo paper described how the team combined tree search with neural networks. One network proposed promising moves, another helped evaluate positions."),
    insight:t("Помимо партий экспертов, система училась на опыте игры с самой собой.", "Along with expert games, self-play supplied learning experience."),
    source:"https://www.nature.com/articles/nature16961"
  },
  {
    year:2017,by:"Vaswani et al.",
    name:t("Трансформер", "The Transformer"),
    body:t("В статье Attention Is All You Need исследователи представили архитектуру для машинного перевода. Механизм внимания позволяет каждому элементу последовательности получать информацию от других элементов.", "Attention Is All You Need introduced a machine translation architecture. An attention mechanism lets each element of a sequence collect information from other elements."),
    insight:t("При обучении многие позиции можно обрабатывать параллельно. Эта идея стала основой множества языковых моделей.", "Training can process many positions in parallel. The design became a foundation for many language models."),
    source:"https://arxiv.org/abs/1706.03762"
  },
  {
    year:2020,by:"Ho · Jain · Abbeel",
    name:t("Рисунок из шума", "Pictures from noise"),
    body:t("Работа DDPM показала, как получать качественные изображения с помощью диффузионной модели. При обучении к примерам добавляют шум, а сеть учится оценивать его вклад.", "The DDPM paper demonstrated high-quality image synthesis using a diffusion model. Training adds noise to examples and teaches a network to estimate its contribution."),
    insight:t("При генерации процесс разворачивают и постепенно уточняют изображение, начиная со случайного шума.", "At generation time the process runs in reverse, gradually refining an image from random noise."),
    source:"https://arxiv.org/abs/2006.11239"
  },
  {
    year:2021,by:"DeepMind · AlphaFold",
    name:t("Форма белка по последовательности", "From sequence to protein structure"),
    body:t("Исследователи применили AlphaFold для предсказания пространственной структуры белков человека в масштабе почти всего протеома. Результаты помогают учёным выдвигать гипотезы о функциях белков.", "Researchers applied AlphaFold to predict three-dimensional structures across nearly the entire human proteome. The results help scientists form hypotheses about protein function."),
    insight:t("Надёжность предсказаний зависит от участка белка. Оценки уверенности помогают заметить проблемные области.", "Reliability can vary along a protein chain. Confidence estimates help identify uncertain regions."),
    source:"https://www.nature.com/articles/s41586-021-03828-1"
  },
  {
    year:2022,by:"OpenAI · ChatGPT",
    name:t("Диалог с языковой моделью", "A conversation with a language model"),
    body:t("OpenAI представила исследовательскую версию ChatGPT. В ходе обучения люди показывали примеры диалогов и сравнивали варианты ответов. Модель училась учитывать предпочтения участников.", "OpenAI released a research preview of ChatGPT. During training, people demonstrated conversations and ranked alternative responses. The model learned from those preferences."),
    insight:t("Удобство диалога позволяет уточнять запрос. Убедительные ответы по-прежнему требуют проверки.", "A conversational interface makes follow-up questions easy. Persuasive responses still need verification."),
    source:"https://openai.com/index/chatgpt/"
  },
  {
    year:2025,by:"DeepSeek · R1",
    name:t("Награда за решение", "Rewarding problem solving"),
    body:t("В отчёте о серии R1 описаны эксперименты с обучением с подкреплением. Для части математических задач правильность конечного ответа можно проверить автоматически и использовать для обратной связи.", "The R1 report described experiments in reinforcement learning. For some mathematics problems a system can verify the final answer automatically and use that check as feedback."),
    insight:t("Оценить свободный текст этим же способом сложнее. Критерий успеха должен соответствовать задаче.", "Open-ended writing is harder to assess this way. The success criterion has to fit the task."),
    source:"https://arxiv.org/abs/2501.12948"
  }
]

function Wave({step}:{step:number}){
  return <svg viewBox="0 0 520 320" aria-hidden="true" className="edu-wave">
    {Array.from({length:44},(_,i)=>{
      const phi=i/44*Math.PI, a=step*Math.PI/6
      const x=260+86*Math.sin(2*phi+a)
      const y=160+45*Math.cos(4*phi+a)
      return <ellipse key={i} cx={x} cy={y} rx={144+24*Math.sin(phi+a)} ry={58+25*Math.cos(2*phi-a)}
        transform={`rotate(${i*4+step*13} ${x} ${y})`}
        fill="none" stroke="currentColor" strokeWidth=".9" opacity={0.24+.25*Math.sin(phi)}/>
    })}
  </svg>
}

export default function History({en}:{en:boolean}){
  const [index,select]=useState(0)
  const lang=en?"en":"ru"
  const moment=moments[index]
  return <div className="edu-page">
    <div className="edu-label"><HistoryIcon size={17}/>{en?"Selected milestones":"Ключевые события"} · 1950–2025</div>
    <h1>{en?"A history of AI":"История ИИ"}</h1>
    <div className="edu-years" role="group" aria-label={en?"Select a year":"Выберите год"}>
      {moments.map((m,i)=><button key={m.year} onClick={()=>select(i)} aria-pressed={i===index}>{m.year}</button>)}
    </div>
    <div className="edu-moment" key={moment.year} aria-live="polite">
      <div className="edu-timeart"><Wave step={index}/><strong>{moment.year}</strong></div>
      <article>
        <span className="edu-label">{moment.by}</span>
        <h2>{moment.name[lang]}</h2>
        <p>{moment.body[lang]}</p>
        <p>{moment.insight[lang]}</p>
        <a href={moment.source} rel="noreferrer" target="_blank" className="edu-source"><BookOpen size={16}/>{en?"Read the source":"Открыть источник"}</a>
      </article>
    </div>
    <div className="edu-nav">
      <button className="edu-action" disabled={!index} onClick={()=>select(index-1)} aria-label={en?"Previous event":"Предыдущее событие"}><ChevronLeft size={17}/>{moments[index-1]?.year ?? (en?"Start":"Начало")}</button>
      <code>{index+1} / {moments.length}</code>
      <button className="edu-action" disabled={index===moments.length-1} onClick={()=>select(index+1)} aria-label={en?"Next event":"Следующее событие"}>{moments[index+1]?.year ?? (en?"End":"Конец")}<ChevronRight size={17}/></button>
    </div>
  </div>
}
