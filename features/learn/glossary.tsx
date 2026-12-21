"use client"

import {useState} from "react"
import {BookA, BookOpen, Plus, Search, X} from "lucide-react"
import {t} from "./content"

const terms = [
  {
    name:t("Искусственный интеллект","Artificial intelligence"), tag:"AI ИИ", lesson:"neuron",
    meaning:t("Область, где изучают, как поручить машине задачи вроде распознавания речи, планирования и поиска решений. Системы могут применять правила, учиться на данных или сочетать оба подхода.", "A field that studies how to make machines perform tasks such as speech recognition, planning and problem solving. Systems may follow rules, learn from data or combine both.")
  },
  {
    name:t("Машинное обучение","Machine learning"), tag:"ML МО",lesson:"generalization",
    meaning:t("Способ построить модель на примерах. Вместо ручного перечисления всех признаков спама можно показать алгоритму письма, которые человек уже разложил по папкам.", "A way to build a model from examples. A spam filter can learn from messages that a person has already sorted into folders.")
  },
  {
    name:t("Нейронная сеть","Neural network"), tag:"NN нейросеть",lesson:"neuron",
    meaning:t("Модель из связанных вычислительных элементов. В сети для распознавания цифр первые слои могут реагировать на штрихи, а более глубокие используют их сочетания.", "A model of connected computational units. In a digit classifier, early layers may respond to strokes while deeper ones use their combinations.")
  },
  {
    name:t("Модель","Model"),tag:"алгоритм",lesson:"gradient",
    meaning:t("Правило вычисления результата по входным данным вместе с настроенными параметрами. Примером служит формула, которая оценивает время в пути по расстоянию и пробкам.", "A way to compute outputs from inputs together with its fitted parameters. One example estimates travel time from distance and traffic.")
  },
  {
    name:t("Признак","Feature"),tag:"вход input",lesson:"pixels",
    meaning:t("Свойство, по которому модель принимает решение. У письма это может быть число ссылок, у изображения — яркость пикселя. Сеть может сама построить новые признаки.", "A property used in making a decision. A message has a link count, a pixel has brightness. Networks can also construct new features.")
  },
  {
    name:t("Метка","Label"),tag:"класс target",lesson:"generalization",
    meaning:t("Целевой ответ в примере для обучения с учителем. Для фотографии кошки меткой может быть слово «кошка». Ошибки в метках влияют на то, чему учится модель.", "A target answer in a supervised example. A picture of a cat might have the label “cat”. Labelling errors can change what a model learns.")
  },
  {
    name:t("Вес","Weight"),tag:"параметр parameter",lesson:"neuron",
    meaning:t("Коэффициент, на который умножают сигнал. При прочих равных смена знака веса разворачивает направление влияния входа на взвешенную сумму.", "A coefficient multiplying a signal. All else equal, changing a weight’s sign reverses the input’s contribution to the weighted sum.")
  },
  {
    name:t("Функция потерь","Loss function"),tag:"ошибка error mse",lesson:"gradient",
    meaning:t("Число, которое алгоритм обучения старается уменьшить. Простой вариант — квадрат разницы между прогнозом и ответом. Большие отклонения тогда обходятся особенно дорого.", "A function training tries to minimise. One option squares the difference between prediction and target, giving larger misses a steeper penalty.")
  },
  {
    name:t("Градиент","Gradient"),tag:"производная derivative",lesson:"gradient",
    meaning:t("Вектор частных производных. В данной точке он указывает направление наиболее быстрого роста гладкой функции при обычной евклидовой мере длины. Для снижения потерь часто делают небольшой шаг в обратную сторону.", "A vector of partial derivatives. At a point it indicates the direction of steepest increase of a smooth function under Euclidean distance. A small step in the opposite direction often lowers loss.")
  },
  {
    name:t("Переобучение","Overfitting"),tag:"обобщение generalisation",lesson:"generalization",
    meaning:t("Модель слишком точно повторяет случайные особенности учебных данных. Например, она связывает кошек с цветом ковра и ошибается на фотографиях из другой квартиры.", "A model learns incidental details of training data. For instance, it associates cats with a rug colour and fails on photos from a different home.")
  },
  {
    name:t("Пиксель","Pixel"),tag:"RGB",lesson:"pixels",
    meaning:t("Элемент растрового изображения. Его значение может быть одним числом для оттенка серого или набором чисел для нескольких цветовых каналов.", "One element of a raster image. It can hold one greyscale number or a set of numbers for several colour channels.")
  },
  {
    name:t("Свёртка","Convolution"),tag:"фильтр ядро CNN kernel filter",lesson:"edges",
    meaning:t("Операция, в которой один и тот же небольшой фильтр применяют в разных местах изображения. Благодаря общим весам он может замечать похожие детали в разных углах кадра.", "An operation that applies the same small filter at different locations. Shared weights let it detect similar details in different corners of an image.")
  },
  {
    name:t("Карта признаков","Feature map"),tag:"активация activation",lesson:"pooling",
    meaning:t("Сетка откликов модели. По положению сильного отклика можно судить, на каком участке снимка фильтр заметил искомый признак.", "A grid of model responses. The location of a strong response can indicate where a filter found a pattern.")
  },
  {
    name:t("Пулинг","Pooling"),tag:"сжатие max average",lesson:"pooling",
    meaning:t("Способ объединить несколько соседних значений в одно. Часто берут максимум или среднее по каждому окну.", "A way to combine nearby values into one. Common choices use the maximum or average in each window.")
  },
  {
    name:t("Языковая модель","Language model"),tag:"LLM генерация",lesson:"sampling",
    meaning:t("Модель закономерностей языка. Авторегрессионная модель оценивает вероятности следующих токенов по уже известному фрагменту и может продолжать его шаг за шагом.", "A model of patterns in language. An autoregressive model estimates next-token probabilities from the available prefix and can extend it step by step.")
  },
  {
    name:t("Токен","Token"),tag:"токенизация BPE tokenizer",lesson:"tokens",
    meaning:t("Единица, на которую токенизатор делит данные. Одна строка может занимать разное число токенов у моделей с разными словарями.", "A unit produced by a tokenizer. The same text can take different numbers of tokens in models with different vocabularies.")
  },
  {
    name:t("Эмбеддинг","Embedding"),tag:"вектор vector",lesson:"tokens",
    meaning:t("Вектор, представляющий объект, например токен или изображение. Способ обучения определяет, какие свойства объекта будут отражены в координатах.", "A vector representing an object such as a token or image. The training objective influences which properties the vector encodes.")
  },
  {
    name:t("Внимание","Attention"),tag:"самовнимание self QKV",lesson:"attention",
    meaning:t("Механизм, который определяет пропорции для смешивания информации из разных позиций. Веса зависят от запроса и ключей.", "A mechanism for weighting information from different positions before mixing it. Weights depend on the query and keys.")
  },
  {
    name:t("Трансформер","Transformer"),tag:"architecture архитектура",lesson:"attention",
    meaning:t("Архитектура сети, в которой последовательно применяют блоки внимания и преобразования признаков. Её используют для работы с текстом, изображениями и другими данными.", "A network architecture built around repeated attention and feature transformations. Its applications include text, images and other data.")
  },
  {
    name:t("Температура","Temperature"),tag:"softmax семплирование sampling logits",lesson:"sampling",
    meaning:t("Положительный коэффициент, на который делят оценки перед получением вероятностей. При прочих равных более высокая температура даёт больше разнообразия при случайном выборе.", "A positive factor that divides scores before conversion to probabilities. All else equal, higher temperature encourages more variety in random draws.")
  }
]

export function Glossary({en,go}:{en:boolean;go:(path:string)=>void}){
  const [query,search]=useState("")
  const compact = (s:string)=>s.toLowerCase().replace(/ё/g,"е").trim()
  const matches = terms.filter(t=>compact([t.name.ru,t.name.en,t.tag].join(" ")).includes(compact(query)))
  const lang = en?"en":"ru"
  return <section className="edu-glossary">
    <div className="edu-heading">
      <h2><BookA size={26}/>{en?"Glossary":"Словарь"}</h2>
      <label className="edu-search">
        <Search size={17}/>
        <input type="search" value={query} aria-label={en?"Search terms":"Поиск терминов"} placeholder={en?"Search terms in RU or EN":"Поиск на русском и английском"} onChange={event=>search(event.target.value)}/>
      </label>
    </div>
    {!matches.length&&<div className="edu-row"><p>{en?"No matching terms.":"Терминов по запросу нет."}</p><button className="edu-action" onClick={()=>search("")}><X size={15}/>{en?"Clear search":"Сбросить поиск"}</button></div>}
    <div className="edu-terms">
      {matches.map(term=><details key={term.name.en}>
        <summary>{term.name[lang]}<Plus size={18}/></summary>
        <p>{term.meaning[lang]}</p>
        <button className="edu-source" onClick={()=>go("learn/"+term.lesson)}><BookOpen size={16}/>{en?"Related lesson":"К уроку по теме"}</button>
      </details>)}
    </div>
    <a className="edu-source" href="https://developers.google.com/machine-learning/intro-to-ml/what-is-ml" rel="noreferrer" target="_blank"><BookOpen size={16}/>Google · What is Machine Learning?</a>
  </section>
}
