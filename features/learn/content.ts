export type Copy = {ru:string; en:string}
export const t = (ru:string, en:string):Copy => ({ru, en})

export const tracks = [
  {
    id:"fundamentals", color:"#58ead4", lab:"train",
    title:t("Как учится сеть", "How networks learn"),
    desc:t("Настройте один нейрон, научите его исправлять ошибки и проверьте, как он справится с новыми данными.", "Tune a single neuron, teach it to correct its mistakes and see how it handles new data."),
    practice:t("Обучить нейросеть", "Train a network")
  },
  {
    id:"vision", color:"#9dbbff", lab:"vision",
    title:t("Компьютерное зрение","Computer vision"),
    desc:t("Разберите изображение на цветовые каналы и найдите границы объектов с помощью маленького фильтра.","Separate an image into colour channels and find object boundaries with a tiny filter."),
    practice:t("Исследовать изображение", "Explore an image")
  },
  {
    id:"language", color:"#c2aaff", lab:"language",
    title:t("Языковые модели","Language models"),
    desc:t("Проследите путь от букв до вероятностей. Выясните, почему одинаковое начало допускает разные продолжения.","Follow letters all the way to probabilities and see why one prompt can have many endings."),
    practice:t("Исследовать текст","Explore a text")
  }
]

const google = "https://developers.google.com/machine-learning/crash-course/"
const stanford = "https://cs231n.github.io/"
const arxiv = "https://arxiv.org/abs/"
export const references = {
  neuron: ["Google · Neural networks", google + "neural-networks/activation-functions"],
  gradient: ["Google · Gradient descent", google + "linear-regression/gradient-descent"],
  data: ["Google · Dividing datasets", google + "overfitting/dividing-datasets"],
  pixels: ["Stanford · Image classification", stanford + "classification/"],
  sobel: ["OpenCV · Image gradients", "https://docs.opencv.org/3.4.3/d5/d0f/tutorial_py_gradients.html"],
  convolution: ["Stanford · Convolutional networks", stanford + "convolutional-networks/"],
  bpe: ["Sennrich et al. · Subword units", arxiv + "1508.07909"],
  vectors: ["Mikolov et al. · Word representations", arxiv + "1301.3781"],
  attention: ["Vaswani et al. · Attention Is All You Need", arxiv + "1706.03762"],
  sampling: ["Holtzman et al. · Neural text generation", arxiv + "1904.09751"]
}

type Lesson = {
  id:string; track:number; title:Copy; hint:Copy; simple:Copy; deep:Copy;
  formula:string; task:Copy; question:Copy; choices:Copy[]; answer:number;
  why:Copy; refs:Array<keyof typeof references>
}
export const lessons:Lesson[] = [
  {
    id:"neuron",track:0,title:t("Когда срабатывает нейрон", "When a neuron fires"),
    hint:t("Входы, веса и порог","Inputs, weights and threshold"),
    simple:t("Представьте фонарь с двумя датчиками. Один сообщает, что стемнело, другой замечает свет фар. Первый сигнал повышает шанс включения, второй мешает ему. Силу влияния сигнала называют весом.\n\nНаш искусственный нейрон складывает вклады датчиков и вычитает порог. Если результат не меньше нуля, фонарь загорается. Попробуйте принять решение за него.", "Imagine a lamp with two sensors. One detects nightfall. The other notices passing headlights. The first signal favours switching on, the second pushes the other way. The strength of a signal’s influence is its weight.\n\nOur artificial neuron adds the contributions and subtracts a threshold. A result of zero or more turns on the lamp. Try making that decision yourself."),
    deep:t("Пусть x₁ = 1, когда темно, и x₂ = 1, когда видны фары. Смещение b = −0.4 задаёт порог. Функция активации превращает сумму z в двоичный выход. При фиксированных весах граница между решениями линейна.\n\nУ ступеньки производная равна нулю почти всюду. Для обучения градиентным спуском часто используют другие функции, например ReLU для скрытых слоёв.", "Set x₁ = 1 when it is dark and x₂ = 1 for headlights. A bias b = −0.4 sets the threshold. An activation function maps the sum z to a binary output. At fixed weights, the decision boundary is linear.\n\nThe step function has zero derivative almost everywhere. Gradient-based training often uses other functions, such as ReLU for hidden layers."),
    formula:"z = w₁x₁ − 0.3x₂ − 0.4  ·  y = 1[z ≥ 0]",
    task:t("На улице темно. Включите фары и найдите минимальный вес первого датчика, при котором фонарь горит.","It is dark. Turn on the headlights and find the smallest first weight that keeps the lamp on."),
    question:t("Какой вес нужен при включённых фарах?", "What weight do you need when the headlights are on?"),
    choices:[t("0.3","0.3"),t("0.7","0.7"),t("0.4","0.4")],answer:1,
    why:t("Фары отнимают 0.3, а порог равен 0.4. Сумма 0.7 − 0.3 − 0.4 даёт ровно ноль. Этого уже достаточно.","Headlights subtract 0.3 and the threshold is 0.4. The sum 0.7 − 0.3 − 0.4 is exactly zero, which is enough."),
    refs:["neuron"]
  },
  {
    id:"gradient",track:0,title:t("Как исправить ошибку","Correcting an error"),
    hint:t("Потери и градиентный спуск","Loss and gradient descent"),
    simple:t("У модели одна задача — выдать число 2. Пока она отвечает −1. Чтобы измерить ошибку, возведём разницу в квадрат. Получим 9. Это значение называют потерей.\n\nИзобразим потери на графике. Внизу чаши ответ совпадает с целью. Наклон подсказывает, куда двигаться, а скорость обучения задаёт размер поправки. Слишком большая поправка может унести нас ещё дальше от цели.", "The model has one job, to output 2. It currently predicts −1. Square the difference to measure the error. The result is 9. We call this the loss.\n\nPlot the loss as a curve. At the bottom of the bowl, the prediction matches the target. The slope suggests which way to move. The learning rate scales the step. Too big a step can push us further from the target."),
    deep:t("У нашего линейного нейрона вход равен единице, смещения нет. Поэтому прогноз равен весу w. Производная квадратичной потери равна 2(w − 2). Вычитаем её с коэффициентом η.\n\nПри каждом шаге отклонение от цели умножается на 1 − 2η. Оно затухает при 0 < η < 1. В сложной сети обратное распространение ошибки вычисляет частные производные по многим весам сразу.", "Our linear neuron has unit input and no bias, so its prediction is its weight w. The derivative of the squared loss is 2(w − 2). Subtract it after scaling by η.\n\nEach step multiplies the deviation by 1 − 2η. It decays for 0 < η < 1. In a larger network, backpropagation computes partial derivatives with respect to many weights."),
    formula:"L = (w − 2)²  ·  w′ = w − η · 2(w − 2)",
    task:t("Сделайте два шага при η = 0.25. Начните заново и сравните с η = 1.","Take two steps at η = 0.25. Reset and compare with η = 1."),
    question:t("Что происходит при η = 1 в этом примере?","What happens at η = 1 in this example?"),
    choices:[t("Потери сразу обнуляются","Loss immediately drops to zero"),t("Вес остаётся на месте","The weight stays put"),t("Вес скачет между −1 и 5","The weight jumps between −1 and 5")],answer:2,
    why:t("Знак отклонения меняется, но расстояние до цели остаётся равным трём. Квадрат расстояния по-прежнему равен девяти.","The deviation changes sign but the distance stays at three. The squared distance remains nine."),
    refs:["gradient"]
  },
  {
    id:"generalization",track:0,title:t("Проверка на новых данных","Testing on new data"),
    hint:t("Обобщение и переобучение","Generalisation and overfitting"),
    simple:t("Пусть датчик сортирует детали по длине. Короткие помечены бирюзовым, длинные — фиолетовым. Одну короткую деталь по ошибке записали как длинную.\n\nПопробуем простую модель для сравнения с нейросетью. Она смотрит на k ближайших по длине примеров и берёт цвет большинства. При k = 1 она повторит все учебные ответы, даже опечатку. Проверим, как это сказалось на другой партии.", "A sensor sorts parts by length. Short parts are teal and long ones violet. One short part was accidentally labelled long.\n\nTry a simple alternative to a network. It takes the majority colour among the k closest training lengths. At k = 1 it can reproduce every training label, including the mistake. See what that does to a new batch."),
    deep:t("Для одномерного k-NN используем расстояние |x − xᵢ|. Длина обучающей детали равна 10i, проверочной — 10i + 2, где i от 0 до 9. Истинная граница равна 50. В обучении метка для 20 искажена.\n\nПо проверочной выборке выбирают k. Чтобы оценить итоговую модель без смещения от этого выбора, нужна ещё одна, тестовая, выборка. Здесь мы подбираем k, поэтому итоговой оценки на тесте нет.", "Use |x − xᵢ| as the distance in one-dimensional k-NN. Training lengths are 10i and validation lengths are 10i + 2 for i from 0 to 9. The true cut-off is 50. The training label at 20 is corrupted.\n\nWe choose k on the validation set. To estimate performance without bias from that choice, we would need a separate test set. Here we tune k, so we report no final test score."),
    formula:"accuracy = N(correct) / N(total)",
    task:t("Меняйте число соседей. Крестик отмечает несовпадение с меткой ряда. Найдите максимум точности на проверке.","Vary the number of neighbours. A cross marks a disagreement with a row’s label. Maximise validation accuracy."),
    question:t("При каком k модель верно сортирует все проверочные детали?","Which k sorts every validation part correctly?"),
    choices:[t("k = 3","k = 3"),t("k = 1","k = 1"),t("k = 5","k = 5")],answer:0,
    why:t("Три соседа исправляют ошибку рядом с 20. При пяти соседях ошибочная метка сдвигает решение для длины 42.","Three neighbours outvote the wrong label near 20. With five neighbours, the wrong label changes the decision at length 42."),
    refs:["pixels","data"]
  },
  {
    id:"pixels",track:1,title:t("Цвет в трёх числах","Colour in three numbers"),
    hint:t("Пиксели, RGB и масштаб","Pixels, RGB and scaling"),
    simple:t("При сильном увеличении фотография распадается на сетку цветных точек. В обычном RGB-изображении каждой точке соответствует тройка чисел. Каждое управляет одним каналом света — красным, зелёным или синим.\n\nОтключите два канала, чтобы увидеть оставшийся. Затем выставьте все три на одинаковый уровень. Получится серый цвет, от чёрного до белого.", "Zoom far enough into a photo and you find a grid of coloured dots. Each dot in an RGB image has three numbers. Each controls one channel of light, red, green or blue.\n\nSwitch off two channels to isolate the third. Set all three to the same level to get a shade of grey, from black to white."),
    deep:t("В одной из распространённых раскладок тензор имеет форму H × W × 3. Для 8 бит на канал один элемент лежит в диапазоне от 0 до 255. Деление на 255 переводит значения в диапазон от 0 до 1.\n\nЭто лишь один способ подготовки входа. Для предобученной сети важно повторить обработку её обучающих данных, включая порядок каналов и нормализацию.", "One common tensor layout is H × W × 3. With eight bits per channel, an element ranges from 0 to 255. Dividing by 255 rescales it into the interval from 0 to 1.\n\nThat is one preprocessing option. For a pretrained network, reproduce the transformations used during training, including channel order and normalisation."),
    formula:"x = [R, G, B] / 255",
    task:t("Получите ярко-жёлтый пиксель. Поднимите красный и зелёный до предела, затем уберите синий.","Make a bright yellow pixel. Maximise red and green, then remove blue."),
    question:t("Как выглядит этот жёлтый пиксель после деления на 255?","How is this yellow pixel represented after division by 255?"),
    choices:[t("[1, 0, 1]","[1, 0, 1]"),t("[1, 1, 0]","[1, 1, 0]"),t("[0, 1, 1]","[0, 1, 1]")],answer:1,
    why:t("Красный и зелёный дают по 255 / 255 = 1. Синий отключён и остаётся равным нулю.","The red and green channels each give 255 / 255 = 1. The blue channel stays at zero."),
    refs:["pixels"]
  },
  {
    id:"edges",track:1,title:t("Откуда берётся контур","Finding edges"),
    hint:t("Ядро свёртки и контраст","Filter kernels and contrast"),
    simple:t("Чтобы увидеть границу предмета, сравним яркость слева и справа. Небольшой фильтр смотрит сразу на девять пикселей. Он вычитает левый столбец из правого и удваивает вклад центральной строки.\n\nОдинаковые столбцы дают ноль. Резкий переход даёт большое по модулю число. Повторяя сравнение по всему снимку, мы строим карту вертикальных границ.", "To find a boundary, compare brightness on the left and right. A tiny filter looks at nine pixels. It subtracts the left column from the right and counts the middle row twice.\n\nMatching columns give zero. A sharp transition gives a large magnitude. Repeating this comparison across a photo maps its vertical edges."),
    deep:t("Здесь работает горизонтальная производная Собеля. Для одного положения окна умножаем пиксели на соответствующие коэффициенты ядра K, затем суммируем. Положительный отклик означает рост яркости вправо.\n\nЯдро не переворачиваем, поэтому математически это взаимная корреляция. В свёрточных сетях такую операцию обычно называют свёрткой. Веса ядра там часто обучаются.", "Here we use the horizontal Sobel derivative. At one window position, multiply pixels by their corresponding kernel entries and sum the products. A positive response means brightness increases to the right.\n\nWithout flipping the kernel, this operation is cross-correlation. Convolutional networks usually call it a convolution and often learn the kernel weights."),
    formula:"s = Σᵢⱼ Xᵢⱼ Kᵢⱼ = 4 · (R − L)",
    task:t("Сравните отклик фильтра при разном контрасте. Поменяйте стороны местами.","Compare responses at different contrasts. Swap the two sides."),
    question:t("Что изменится при обмене левой и правой сторон разной яркости?","What changes if you swap the darker and lighter sides?"),
    choices:[t("Только знак отклика","Only the sign of the response"),t("Отклик удвоится","The response doubles"),t("Контраст исчезнет","The contrast vanishes")],answer:0,
    why:t("Коэффициенты в противоположных столбцах равны по модулю и отличаются знаком. Разность R − L превращается в L − R.","Opposite columns have weights of the same magnitude with opposite signs. R − L becomes L − R."),
    refs:["sobel","convolution"]
  },
  {
    id:"pooling",track:1,title:t("Как сократить карту признаков","Shrinking a feature map"),
    hint:t("Максимум и среднее в окне","Max and average pooling"),
    simple:t("Пусть светлая клетка означает, что фильтр нашёл контур. На следующем слое достаточно знать, есть ли он где-то в небольшом участке. Разделим карту на квадраты и оставим в каждом одно число. Так работает пулинг.\n\nМаксимум сохранит самый сильный отклик. Среднее учтёт все четыре значения. Оба способа теряют сведения о точном месте яркой точки.", "A bright cell means a filter found an edge. The next layer may only need to know whether one occurs in a small region. Split the map into squares and keep one number in each. This is pooling.\n\nThe maximum preserves the strongest response. The average uses all four values. Both discard the exact location of the bright spot."),
    deep:t("Окно 2 × 2 с шагом 2 без дополнения превращает карту 4 × 4 в карту 2 × 2. Операция повторяется для каждого канала независимо. Обучаемых параметров у неё нет.\n\nМаксимум устойчив к перестановкам внутри окна. Сдвиг через границу окна уже может изменить результат, поэтому абсолютной устойчивости к сдвигам нет.", "A 2 × 2 window with stride 2 and no padding transforms a 4 × 4 map into a 2 × 2 one. The operation runs independently per channel and has no trainable parameters.\n\nThe maximum is invariant to permutations within one window. Moving across a window boundary can change the result, so full translation invariance is not guaranteed."),
    formula:"Y[i,j] = max X[2i + u, 2j + v], u,v ∈ {0,1}",
    task:t("Нажимайте на клетки, чтобы менять их значение. Сравните два способа объединения.","Click cells to toggle their values. Compare the two pooling methods."),
    question:t("В окне одна единица и три нуля. Что выдаст среднее?", "One window has a single one and three zeros. What is the average?"),
    choices:[t("1","1"),t("0.75","0.75"),t("0.25","0.25")],answer:2,
    why:t("Сумма равна единице. Делим на все четыре клетки, в том числе нулевые. Максимум в том же окне равен единице.","The sum is one. Divide by all four cells, including the zeros. Max pooling on the same window gives one."),
    refs:["convolution"]
  },
  {
    id:"tokens",track:2,title:t("Из букв в векторы","From letters to vectors"),
    hint:t("Токены, словарь и эмбеддинги","Tokens, vocabulary and embeddings"),
    simple:t("Модели нужен способ обозначить каждую часть текста числом. Токенизатор делит строку на кусочки — токены. Ими могут быть буквы, части слов, слова целиком и даже знаки препинания. У каждого токена в словаре есть номер.\n\nНомер ведёт к строке таблицы с числами. Эта строка называется эмбеддингом. При обучении модели меняются сами числа в строках. Номера служат адресами.", "A model needs a numerical way to represent pieces of text. A tokenizer splits the string into pieces called tokens. They can be letters, parts of words, whole words or punctuation. Every token has a vocabulary ID.\n\nAn ID points to a row of numbers called an embedding. Training can change the numbers in each row. The IDs serve as addresses."),
    deep:t("При обучении BPE частые соседние пары объединяют в новые символы. Для обработки нового текста используют уже заданный порядок объединений. Здесь заданы два правила для латинских букв. Полноценный токенизатор может начинать с байтов и отдельно обрабатывать пробелы.\n\nПусть E — матрица размера |V| × d. По индексу i берём строку из d координат. Соседство номеров в словаре само по себе ничего не говорит о сходстве векторов.", "BPE learns merges of frequent adjacent pairs. A new string follows an existing merge order. This example has two fixed rules for Latin letters. Full tokenizers may start from bytes and use special handling for whitespace.\n\nLet E be a |V| × d matrix. At index i, look up a row of d coordinates. Adjacent vocabulary IDs alone tell us nothing about the similarity of those vectors."),
    formula:"eᵢ = E[i, :]  ·  shape(E) = |V| × d",
    task:t("Примените к banana оба правила по порядку. Выберите токен и посмотрите на его учебный вектор.","Apply both rules to banana in order. Select a token to inspect its example vector."),
    question:t("Почему два фрагмента an после первого шага имеют одинаковый номер?","Why do both an fragments have the same ID after step one?"),
    choices:[t("Они стоят на одной позиции","They occupy the same position"),t("Они обозначают один токен словаря","They are the same vocabulary token"),t("У всех пар букв один номер","All letter pairs have one ID")],answer:1,
    why:t("Общий словарь присваивает одинаковому токену один индекс. Позиция и контекст могут изменить его представление позже.","A shared vocabulary gives each token a fixed ID. Position and context can change its representation later."),
    refs:["bpe","vectors"]
  },
  {
    id:"attention",track:2,title:t("Как слова влияют друг на друга","How words influence each other"),
    hint:t("Внимание в трансформере","Attention in a Transformer"),
    simple:t("Прочитайте «Пёс догнал мяч». Представим, что последнее слово собирает подсказки у остальных. Сначала оно формирует запрос. У каждого слова есть ключ, по которому можно оценить, насколько хорошо оно подходит к запросу.\n\nМеханизм внимания переводит оценки в доли и смешивает сведения от слов в этих пропорциях. В трансформере несколько таких механизмов работают параллельно. Каждый может заметить свою связь.", "Read “Dogs chase balls”. Imagine the last word collecting clues from the others. First it forms a query. Each word has a key that can be compared with the query.\n\nAttention turns the scores into shares and mixes information in those proportions. A Transformer runs several such mechanisms in parallel. Each can capture a different relationship."),
    deep:t("В одном блоке самовнимания линейные преобразования входных векторов дают запросы Q, ключи K и значения V. Для последнего токена делим скалярные произведения q·kᵢ на √dₖ и применяем softmax. Полученные веса задают взвешенную сумму строк V.\n\nВ авторегрессионном декодере маска скрывает будущие позиции. После внимания блок также применяет к каждой позиции полносвязную сеть. Остаточные связи помогают сохранять входную информацию.", "Linear projections of the inputs in self-attention produce queries Q, keys K and values V. For the last token we divide dot products q·kᵢ by √dₖ, then apply softmax. The weights form a weighted sum of the rows of V.\n\nAn autoregressive decoder masks future positions. The block also applies a feed-forward network to each position after attention. Residual connections help preserve input information."),
    formula:"Attention(Q,K,V) = softmax(QKᵀ / √dₖ) V",
    task:t("Измените запрос последнего слова. Сравните доли первых двух слов при одинаковых координатах запроса.","Change the final word’s query. Compare the first two weights when the query coordinates match."),
    question:t("Какова сумма весов внимания одной головы для одного запроса?", "What is the sum of attention weights in one head for one query?"),
    choices:[t("Всегда 1 после softmax","Always 1 after softmax"),t("Равна числу токенов","The number of tokens"),t("Зависит от длины вектора","It depends on vector length")],answer:0,
    why:t("Softmax делит каждую экспоненту на их общую сумму. Отображаемые проценты могут немного отличаться из-за округления.","Softmax divides each exponential by the sum of all exponentials. Displayed percentages can differ slightly due to rounding."),
    refs:["attention"]
  },
  {
    id:"sampling",track:2,title:t("Как выбрать продолжение","Choosing what comes next"),
    hint:t("Вероятность, температура и случайность","Probability, temperature and chance"),
    simple:t("У строки «За окном» много возможных продолжений. Языковая модель даёт каждому варианту оценку. Затем программа переводит оценки в вероятности и случайно выбирает токен с учётом этих вероятностей. Выбранный фрагмент входит в контекст следующего шага.\n\nТемпература меняет соотношение шансов. При низкой температуре лидер почти всегда выигрывает. При высокой чаще выпадают редкие варианты. Даже очень вероятное продолжение может быть неверным.", "Many words could follow “Outside there is”. A language model scores the options. A program turns these scores into probabilities and samples a token using those odds. The chosen fragment becomes part of the context for the next step.\n\nTemperature changes the odds. At low temperatures the leader almost always wins. Higher temperatures make rare alternatives more common. Even very likely completions can be false."),
    deep:t("Пусть zᵢ — логит токена i. Для T > 0 softmax нормирует экспоненты zᵢ / T. При T → 0 распределение концентрируется на максимальных логитах. При T → ∞ и конечном словаре с конечными логитами распределение стремится к равномерному.\n\nЗдесь все три логита заданы заранее. Каждый розыгрыш использует тот же контекст. В настоящей авторегрессионной генерации модель пересчитывает логиты после каждого добавленного токена.", "Let zᵢ be token i’s logit. For T > 0, softmax normalises the exponentials of zᵢ / T. As T approaches zero, mass concentrates on the largest logits. For a finite vocabulary with finite logits, probabilities approach uniformity as T goes to infinity.\n\nOur three logits are fixed. Every draw reuses the same context. In autoregressive generation the model recomputes logits after adding each token."),
    formula:"pᵢ = exp(zᵢ / T) / Σⱼ exp(zⱼ / T)",
    task:t("Сделайте по 100 выборов при низкой и высокой температуре. Сопоставьте частоты и вероятности.","Make 100 draws at low and high temperatures. Compare counts and probabilities."),
    question:t("Что произойдёт при увеличении температуры с 0.2 до 2?", "What happens when temperature goes from 0.2 to 2?"),
    choices:[t("Лидер станет ещё вероятнее","The leader gets even more likely"),t("Все продолжения поменяются местами","All rankings reverse"),t("Шансы вариантов сблизятся","The probabilities get closer")],answer:2,
    why:t("Положительная температура сохраняет порядок логитов. Чем она больше, тем меньше разница между ними после деления.","A positive temperature preserves logit order. Increasing it shrinks the gaps between scaled logits."),
    refs:["sampling"]
  }
]
