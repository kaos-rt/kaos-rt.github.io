// Text pairs are [English, Russian]. Both languages use the same code.
const stm32Demo = 'https://github.com/kaos-rt/kaos-rt-demo-stm32f407';
const blinkIds = `typedef enum { FSM_Button, FSM_Blink, FSM_LAST } fsm_id_t;
typedef enum { SampleButton, ButtonPressed, BlinkTick, FSM_EVENT_COUNT } fsm_event_t;`;

const guides = [
  {
    id: 'first-steps',
    title: ['First steps', 'Первые шаги'],
    heading: ['Blink + Button', 'Светодиод и кнопка'],
    summary: [
      'On the STM32F407 Black Board, LED0 starts at 1 Hz. Each press of KEY0 switches between 1 Hz and 5 Hz. Holding the button counts as one press.',
      'На STM32F407 Black Board светодиод LED0 мигает раз в секунду. Кнопка KEY0 переключает частоту между 1 и 5 Гц. Удержание кнопки считается одним нажатием.'
    ],
    keywords: 'STM32F407ZET6 LED0 PF9 KEY0 PE4 SampleButton ButtonPressed BlinkTick FSM_Button FSM_Blink ST-Link GPIO blink debounce example diagram graph states RELEASED PRESSED SLOW FAST пример кнопка событие дребезг запуск граф схема состояния',
    blocks: [
      {diagram: blinkDiagram},
      {heading: ['The button posts an event', 'Кнопка ставит событие']},
      [
        'A timer posts `SampleButton` every 10 ms. After three matching samples, `button()` accepts the new level. Only the transition from `RELEASED` to `PRESSED` calls `append_event()`.',
        'Таймер ставит событие `SampleButton` каждые 10 мс. Автомат `button()` принимает новый уровень после трёх одинаковых отсчётов подряд. Он вызывает `append_event()` только при переходе из `RELEASED` в `PRESSED`.'
      ],
      {code: `static uint32_t button(uint32_t state, fsm_events_t events)
{
    enum { RELEASED, PRESSED };
    static uint32_t samples;
    uint32_t next = state;

    if (have_event(events, SampleButton) != 0U)
    {
        const GPIO_PinState pin = HAL_GPIO_ReadPin(GPIOE, GPIO_PIN_4);
        const uint32_t level = (pin == GPIO_PIN_RESET) ? PRESSED : RELEASED;

        samples = (level == state) ? 0U : samples + 1U;
        if (samples == 3U)
        {
            next = level;
            samples = 0U;
        }
    }

    if ((state == RELEASED) && (next == PRESSED))
    {
        (void)append_event(FSM_Blink, ButtonPressed);
    }

    return next;
}`},
      {heading: ['The LED reacts to the event', 'Светодиод реагирует на событие']},
      [
        '`ButtonPressed` changes the speed. A separate timer posts `BlinkTick` every 100 ms. When both events arrive together, the two `if` statements apply the new speed first, then handle the tick.',
        'Событие `ButtonPressed` меняет частоту мигания. Отдельный таймер ставит `BlinkTick` каждые 100 мс. Если оба события пришли вместе, две независимые проверки `if` позволяют сначала сменить режим, а затем обработать тик.'
      ],
      {code: `static uint32_t blink(uint32_t state, fsm_events_t events)
{
    enum { SLOW, FAST };
    static uint32_t ticks;

    if (have_event(events, ButtonPressed) != 0U)
    {
        state = (state == SLOW) ? FAST : SLOW;
    }

    if (have_event(events, BlinkTick) != 0U)
    {
        ++ticks;
        if ((state == FAST) || (ticks >= 5U))
        {
            HAL_GPIO_TogglePin(GPIOF, GPIO_PIN_9);
            ticks = 0U;
        }
    }

    return state;
}`},
      [
        'The dispatcher saves each returned state. Both start at zero (`RELEASED` and `SLOW`). LED0 toggles every fifth tick in `SLOW` and every tick in `FAST`. Two toggles make one full blink.',
        'Диспетчер сохраняет состояние каждого автомата. Оба начинают с нуля (`RELEASED` и `SLOW`). В режиме `SLOW` светодиод переключается каждый пятый тик, в `FAST` — каждый тик. Два переключения дают один полный цикл мигания.'
      ],
      {heading: ['Run it on the STM32F407 Black Board', 'Запуск на STM32F407 Black Board']},
      [
        'Check your STM32F407ZET6 board revision. LED0 uses PF9 and KEY0 uses PE4, both active low. Clone the demo with its kernel submodule.',
        'Пример рассчитан на STM32F407ZET6 с LED0 на PF9 и KEY0 на PE4. У обоих активный уровень низкий. Сверьте выводы с вашей ревизией платы. Клонируйте демо вместе с подмодулем ядра.'
      ],
      {shell: 'git clone --recurse-submodules https://github.com/kaos-rt/kaos-rt-demo-stm32f407.git'},
      {heading: ['1. Configure LED0 and KEY0', '1. Настройте LED0 и KEY0']},
      {details: ['GPIO setup in main.c', 'Настройка GPIO в main.c'],
        body: [
          'In `Core/Src/main.c`, paste this into `MX_GPIO_Init()` inside `USER CODE BEGIN MX_GPIO_Init_2`. TIM2 is already configured.',
          'В `Core/Src/main.c` вставьте этот код в функцию `MX_GPIO_Init()` в блок `USER CODE BEGIN MX_GPIO_Init_2`. TIM2 уже настроен.'
        ],
        code: `__HAL_RCC_GPIOF_CLK_ENABLE();
__HAL_RCC_GPIOE_CLK_ENABLE();

HAL_GPIO_WritePin(GPIOF, GPIO_PIN_9, GPIO_PIN_SET);
GPIO_InitTypeDef led = {
    .Pin = GPIO_PIN_9,
    .Mode = GPIO_MODE_OUTPUT_PP,
    .Pull = GPIO_NOPULL,
    .Speed = GPIO_SPEED_FREQ_LOW
};
HAL_GPIO_Init(GPIOF, &led);

GPIO_InitTypeDef key = {
    .Pin = GPIO_PIN_4,
    .Mode = GPIO_MODE_INPUT,
    .Pull = GPIO_PULLUP
};
HAL_GPIO_Init(GPIOE, &key);`},
      {heading: ['2. Define the machines and events', '2. Определите автоматы и события']},
      [
        'In the top-level `CMakeLists.txt`, change `FSM_TIMER_COUNT=1U` to `FSM_TIMER_COUNT=2U` and reconfigure CMake. Keep `KAOS_PRINTF_UART=OFF`. Replace the two enums in `Core/Inc/fsm_instance.h`.',
        'В корневом `CMakeLists.txt` замените `FSM_TIMER_COUNT=1U` на `FSM_TIMER_COUNT=2U` и заново выполните конфигурацию CMake. Оставьте `KAOS_PRINTF_UART=OFF`. Замените оба перечисления в `Core/Inc/fsm_instance.h`.'
      ],
      {code: blinkIds},
      [
        'The dispatcher visits machines in ID order. `FSM_Button` comes first, so `FSM_Blink` can receive `ButtonPressed` in the same pass.',
        'Диспетчер обходит автоматы по возрастанию ID. Первым идёт `FSM_Button`, поэтому `FSM_Blink` может получить `ButtonPressed` в том же проходе.'
      ],
      {heading: ['3. Start both timers', '3. Запустите оба таймера']},
      [
        'In `Core/Src/main.c`, replace the `fsm_print_uptime()` prototype with these declarations. Replace its definition below `main()` with the two callbacks above.',
        'В `Core/Src/main.c` замените прототип `fsm_print_uptime()` этими двумя объявлениями. Вместо определения функции после `main()` вставьте оба обработчика из примера выше.'
      ],
      {code: `static uint32_t button(uint32_t state, fsm_events_t events);
static uint32_t blink(uint32_t state, fsm_events_t events);`},
      [
        'Replace the three lines starting with `start_fsm()` in `main()`. Keep the existing `main_fsm()` call to run the dispatcher.',
        'В `main()` замените три строки, начиная с вызова `start_fsm()`. Оставьте следующий за ними вызов `main_fsm()` для запуска диспетчера.'
      ],
      {code: `start_fsm();
(void)set_fsm(FSM_Button, button);
(void)set_fsm(FSM_Blink, blink);

const fsm_duration_t sample = fsm_duration_from_ms(10U);
const fsm_duration_t tick = fsm_duration_from_ms(100U);
(void)add_periodical_timer(FSM_Button, sample, to_events_set(SampleButton));
(void)add_periodical_timer(FSM_Blink, tick, to_events_set(BlinkTick));`},
      {heading: ['4. Flash and test', '4. Прошейте плату и проверьте результат']},
      [
        'Connect ST-Link over SWD. Open the project folder in VS Code with the STM32CubeIDE extension and OpenOCD 0.12 or later installed. Select the `Debug` preset, choose `STM32F407: Flash and Run (ST-Link)` and press `F5`. Press, hold and release KEY0. LED0 should change speed once. Press again to switch back.',
        'Подключите ST-Link по SWD. Установите расширение STM32CubeIDE для VS Code и OpenOCD версии 0.12 или новее. Откройте папку проекта в VS Code. Выберите пресет `Debug`, конфигурацию `STM32F407: Flash and Run (ST-Link)` и нажмите `F5`. Нажмите, удерживайте и отпустите KEY0. Скорость мигания LED0 должна измениться один раз. Нажмите ещё раз, чтобы вернуться к исходной частоте.'
      ],
      {note: [
        'A tap shorter than three samples can be missed. If the dispatcher falls behind, repeated ticks merge and the LED blinks more slowly.',
        'Нажатие можно пропустить, если оно не продержалось три опроса. Если диспетчер не успевает обрабатывать тики, они объединяются и светодиод мигает медленнее.'
      ]}
    ],
    links: [
      [[stm32Demo, stm32Demo + '/blob/main/README.ru.md'], 'Build requirements ↗', 'Подготовка к сборке ↗'],
      ['https://github.com/mcauser/BLACK_F407ZE', 'Board pinout ↗', 'Распиновка платы ↗'],
      ['#porting', 'Porting to another MCU →', 'Перенос на другой МК →']
    ]
  },
  {
    id: 'porting',
    title: ['Porting', 'Портирование'],
    heading: ['Porting to a new MCU', 'Перенос на другой МК'],
    summary: [
      'A port gives KAOS-RT a clock and protects shared data when interrupts occur. Keep the board-specific code in your project so you can update the kernel independently.',
      'Порт даёт ядру КАОС источник времени и защищает общие данные при прерываниях. Храните код для конкретной платы в проекте приложения, чтобы обновлять ядро независимо.'
    ],
    keywords: 'MCU STM32F407 CH32V203 Cortex-M RISC-V IRQ TIM2 SysTick PRIMASK fsm_port.h fsm_port.c fsm_instance.h fsm_port_time_init fsm_port_time_now fsm_port_irq_save fsm_port_irq_restore перенос прерывания',
    blocks: [
      {heading: ['1. Add the kernel to your build', '1. Подключите ядро к сборке']},
      [
        'Compile `fsm.c` as C17. Add the kernel and application headers to the include path. Include `fsm.h` in your application. Set `FSM_TICK_FREQ_HZ` and `FSM_TIMER_COUNT` consistently for all sources, including the port.',
        'Собирайте `fsm.c` как C17. Добавьте каталоги заголовков ядра и приложения в пути поиска. В приложении подключите `fsm.h`. Задайте одинаковые `FSM_TICK_FREQ_HZ` и `FSM_TIMER_COUNT` для всех исходников, включая порт.'
      ],
      [
        'Create `fsm_instance.h` in the application. Number machines and events from zero, leaving the two counts last. Each event ID selects one of 32 bits.',
        'Создайте в приложении `fsm_instance.h`. Нумеруйте автоматы и события с нуля. Последнее значение в каждом перечислении задаёт количество элементов. Номер события выбирает один из 32 битов маски.'
      ],
      {code: `#ifndef FSM_INSTANCE_H_
#define FSM_INSTANCE_H_

${blinkIds}

#endif`},
      {heading: ['2. Connect a continuous clock', '2. Подключите непрерывный счётчик']},
      [
        'Declare the port interface in `fsm_port.h`. Put out-of-line definitions in `fsm_port.c` and compile it with the application. Configure the board clocks before `start_fsm()` calls `fsm_port_time_init()`. Return the low 32 bits of the logical tick count from `fsm_port_time_now()`.',
        'Объявите интерфейс порта в `fsm_port.h`. Вынесите реализации внешних функций в `fsm_port.c` и добавьте его в сборку. Настройте тактирование до вызова `start_fsm()`, который запускает `fsm_port_time_init()`. Из `fsm_port_time_now()` возвращайте младшие 32 бита счётчика логических тиков.'
      ],
      [
        'On STM32F407, TIM2 counts microseconds. The overflow interrupt extends it to 64 bits. At 125 kHz one logical tick takes 8 µs. Shift the full reading before narrowing it so a TIM2 wrap preserves logical time.',
        'На STM32F407 таймер TIM2 считает микросекунды. Обработчик переполнения расширяет счётчик до 64 бит. При 125 кГц один логический тик длится 8 мкс. Сначала сдвиньте все 64 бита и только затем отбросьте старшие, чтобы при переполнении TIM2 отсчёт продолжался.'
      ],
      {code: `FSM_STATIC_ASSERT(FSM_TICK_FREQ_HZ == 125000U, "Expected 8 us ticks");

fsm_time_t fsm_port_time_now(void)
{
    return (fsm_time_t){ .ticks = (uint32_t)(port_uptime_usec() >> 3U) };
}`},
      [
        'The STM32 demo reads `port_uptime_usec()` in the foreground. Service each overflow before the next hardware wrap. Keep the gap between dispatcher time samples below 2³² logical ticks.',
        'В демо для STM32 функцию `port_uptime_usec()` вызывают из основного кода. Обслуживайте каждое переполнение до следующего оборота счётчика. Между отсчётами времени в диспетчере должно пройти меньше 2³² логических тиков.'
      ],
      {heading: ['3. Preserve the IRQ state', '3. Сохраняйте состояние прерываний']},
      [
        'Define `fsm_irq_state_t` in `fsm_port.h`. In `fsm_port_irq_save()`, save the current interrupt mask and disable interrupts that can post events. In `fsm_port_irq_restore()`, restore exactly the saved mask. An inner restore must leave the outer critical section protected.',
        'Определите `fsm_irq_state_t` в `fsm_port.h`. В `fsm_port_irq_save()` сохраните текущую маску и запретите прерывания, из которых могут поступать события. В `fsm_port_irq_restore()` восстановите сохранённую маску. При выходе из вложенной критической секции внешняя должна остаться защищённой.'
      ],
      {details: ['Example for Cortex-M with CMSIS', 'Пример для Cortex-M с CMSIS'],
        body: [
          'Include the device header first. On STM32F407, `PRIMASK` preserves the interrupt mask even if the caller already disabled interrupts.',
          'Сначала подключите заголовок микроконтроллера. На STM32F407 регистр `PRIMASK` позволяет восстановить маску, даже если прерывания уже были запрещены.'
        ],
        code: `typedef uint32_t fsm_irq_state_t;

static inline fsm_irq_state_t fsm_port_irq_save(void)
{
    const fsm_irq_state_t state = __get_PRIMASK();
    __disable_irq();
    return state;
}

static inline void fsm_port_irq_restore(fsm_irq_state_t state)
{
    __set_PRIMASK(state);
}`},
      [
        'Set `FSM_PORT_EVENT_POLL_REQUIRES_IRQ_LOCK` to `1` if reading the pending mask needs protection. Define `FSM_PORT_WEAK` for the compiler’s weak symbols. If `FSM_PROFILE_ENABLE` is on, supply `fsm_profile_tick_t`, `fsm_port_profile_init()` and `fsm_port_profile_now()`.',
        'Если чтение маски событий требует защиты, задайте `FSM_PORT_EVENT_POLL_REQUIRES_IRQ_LOCK=1`. Определите `FSM_PORT_WEAK` для слабых символов компилятора. При включённом `FSM_PROFILE_ENABLE` добавьте `fsm_profile_tick_t`, `fsm_port_profile_init()` и `fsm_port_profile_now()`.'
      ],
      {heading: ['4. Verify the port on the board', '4. Проверьте порт на плате']},
      [
        'Call `start_fsm()`, register a callback with `set_fsm()`, arm a timer, then enter `main_fsm()`. Enable application IRQ sources after registration. The dispatcher handles timer expiry.',
        'Вызовите `start_fsm()`, зарегистрируйте обработчик через `set_fsm()`, запустите таймер и передайте управление `main_fsm()`. Включайте источники событий приложения после регистрации автомата. Таймеры обслуживает диспетчер.'
      ],
      {checks: [
        ['Compare one-shot and periodic timer intervals with an independent clock, including across counter wrap.', 'Сверьте интервалы разового и периодического таймеров с независимыми часами, в том числе при переполнении счётчика.'],
        ['Nest two save/restore pairs. Repeat with interrupts already disabled and check the final mask.', 'Проверьте две вложенные пары сохранения и восстановления маски. Повторите с уже запрещёнными прерываниями и сравните итоговую маску с исходной.'],
        ['Post an event from a real IRQ with `append_event()`. This is the only kernel call allowed in an ISR. Repeated posts of a pending bit coalesce.', 'Поставьте событие из реального прерывания через `append_event()`. Это единственная функция ядра, разрешённая в обработчике прерывания. Повторные установки одного ожидающего бита объединяются.']
      ]}
    ],
    links: [
      [stm32Demo + '/blob/main/Core/Inc/fsm_port.h', 'STM32F407 · IRQ ↗', 'STM32F407 · IRQ ↗'],
      [stm32Demo + '/blob/main/Core/Src/fsm_port.c', 'STM32F407 · TIM2 ↗', 'STM32F407 · TIM2 ↗'],
      ['https://github.com/kaos-rt/kaos-rt-demo-ch32v203c8/blob/main/User/fsm_port.h', 'CH32V203 · SysTick ↗', 'CH32V203 · SysTick ↗'],
      [['https://github.com/kaos-rt/kaos-rt/blob/main/docs/PORTING.md', 'https://github.com/kaos-rt/kaos-rt/blob/main/docs/PORTING.ru.md'], 'Full porting guide ↗', 'Подробное руководство ↗']
    ]
  },
  {
    id: 'timers',
    title: ['Using timers', 'Работа с таймерами'],
    heading: ['Which timer should I use?', 'Как выбрать таймер'],
    summary: [
      'A machine can start a timer and return control while other machines run. Before each pass through the machines, the dispatcher checks which timers are due and posts their events.',
      'Автомат запускает таймер и возвращает управление. Пока он ждёт, другие автоматы продолжают работать. Перед каждым обходом диспетчер проверяет таймеры. Если срок наступил, он ставит событие нужному автомату.'
    ],
    keywords: 'periodic one-shot rearm delay interval drift offset polling sensors temperature pressure Sample timeout cancel одноразовый разовый периодический перезапуск сдвиг смещение накопление опоздание период задержка тайм-аут опрос датчиков температура давление отмена',
    blocks: [
      {checks: [
        ['Use `add_timer()` for a single timeout, such as retrying a request after 100 ms without a reply.', '`add_timer()` — разовый таймер. Подходит для повтора запроса, если за 100 мс не пришёл ответ.'],
        ['Use `add_periodical_timer()` for a regular schedule, such as polling a sensor every 100 ms.', '`add_periodical_timer()` — периодический таймер. Подходит для опроса датчика каждые 100 мс.'],
        ['Use `add_periodical_timer_after()` to set the first delay separately, such as polling after 25 ms and every 100 ms thereafter.', '`add_periodical_timer_after()` — периодический таймер с отдельной начальной задержкой. Например, первый опрос через 25 мс, следующие — каждые 100 мс.']
      ]},
      {heading: ['What if the dispatcher is 20 ms late?', 'Что произойдёт, если диспетчер опоздает на 20 мс?']},
      [
        'Compare a 100 ms periodic timer with a 100 ms one-shot that the machine restarts on each event. Both start at 0 ms. The dispatcher first checks at 120 ms, then every millisecond. The machine handles each event in the same tick.',
        'Сравним два варианта опроса каждые 100 мс. В первом случае автомат запускает периодический таймер один раз. Во втором — перезапускает разовый таймер при каждом срабатывании. Диспетчер впервые проверяет таймеры через 120 мс, затем каждую миллисекунду. Автомат обрабатывает событие в том же тике.'
      ],
      {diagram: () => timerTimeline({
        id: 'restart',
        title: ['Event times after a late check', 'Время постановки событий при поздней проверке'],
        ticks: [0, 100, 200, 300, 400],
        firstDue: 100,
        rows: [
          {name: ['Periodic timer', 'Периодический таймер'], times: [120, 200, 300]},
          {name: ['Rearmed one-shot', 'Разовый с перезапуском'], times: [120, 220, 320]}
        ],
        caption: [
          'The open circle marks the first deadline. Filled marks show when the dispatcher posts the first three events.',
          'Пустой кружок отмечает первый срок. Закрашенные метки показывают, когда диспетчер ставит первые три события.'
        ]
      })},
      [
        'The periodic timer keeps its next deadline at 200 ms, just 80 ms after the first event. Use it when the sampling schedule matters.',
        'У периодического таймера следующий срок остаётся на отметке 200 мс. После первого события до него всего 80 мс. Такой таймер подходит для опроса по расписанию.'
      ],
      [
        'A new `add_timer()` call at 120 ms starts a fresh 100 ms delay. The next deadline is 220 ms. The 20 ms shift persists and further delays add up. Use this pattern when you need a pause after an operation finishes.',
        'Новый вызов `add_timer()` на отметке 120 мс отсчитывает 100 мс заново. Следующий срок наступит на отметке 220 мс. Сдвиг на 20 мс сохранится, а новые опоздания будут накапливаться. Так удобно выдерживать паузу после завершения операции.'
      ],
      {note: [
        'If the first check comes at 350 ms, the periodic timer posts the event once for all three missed deadlines. The next deadline is 400 ms.',
        'Если первая проверка пройдёт только через 350 мс, диспетчер поставит событие периодического таймера один раз за все три пропущенных срока. Следующий срок — 400 мс.'
      ]},
      {heading: ['How the offset grows with each restart', 'Как накапливается сдвиг при перезапуске']},
      [
        'The dispatcher now runs on time. With a periodic timer, measurements start 100 ms apart. If the machine waits for each 20 ms measurement to finish before restarting a 100 ms one-shot, the interval between starts grows to 120 ms.',
        'Теперь диспетчер работает без опозданий. С периодическим таймером измерения начинаются каждые 100 мс. Если автомат перезапускает разовый таймер после завершения измерения, к 20 мс работы датчика добавляются 100 мс ожидания. Между запусками проходит 120 мс.'
      ],
      {diagram: () => timerTimeline({
        id: 'drift',
        title: ['Measurement start times and cumulative offset', 'Начало измерений и накопленный сдвиг'],
        ticks: [0, 100, 200, 300, 400, 500, 600],
        showDrift: true,
        rows: [
          {name: ['Periodic timer', 'Периодический таймер'], times: [100, 200, 300, 400, 500]},
          {name: ['Rearmed one-shot', 'Разовый с перезапуском'], times: [100, 220, 340, 460, 580]}
        ],
        caption: [
          'The orange bars show the offset from the periodic schedule. By the fifth measurement, it has grown to 4 × 20 ms = 80 ms.',
          'Оранжевые отрезки показывают сдвиг относительно расписания. К пятому измерению он достигает 4 × 20 мс = 80 мс.'
        ]
      })},
      {heading: ['Polling two sensors', 'Опрос двух датчиков']},
      [
        'Each machine starts reading its sensor on `Sample`. Both sensors need a reading every 100 ms. Set `delay` to 25 ms for temperature and 75 ms for pressure to stagger their requests by 50 ms.',
        'По событию `Sample` каждый автомат начинает чтение своего датчика. Оба датчика опрашиваются раз в 100 мс. Разные начальные задержки позволяют разнести запросы на 50 мс.'
      ],
      {diagram: () => timerTimeline({
        id: 'poll',
        title: ['Scheduled sensor polls', 'Расписание опроса датчиков'],
        ticks: [0, 100, 200, 300],
        rows: [
          {name: ['Temperature', 'Температура'], times: [25, 125, 225]},
          {name: ['Pressure', 'Давление'], times: [75, 175, 275]}
        ],
        caption: [
          'The schedule assumes both timers start on the same 1 ms tick. Each call reads the clock separately. If the first check is at 80 ms, both machines receive their events in the same pass.',
          'На шкале оба таймера стартуют в одном тике (1 мс). Каждый вызов читает часы отдельно. Если первая проверка пройдёт через 80 мс, оба автомата получат событие в одном проходе.'
        ]
      })},
      [
        'Register both machines with `set_fsm()`. The example needs two free timer slots (`FSM_TIMER_COUNT`). If either timer fails to start, the code cancels the other one.',
        'Зарегистрируйте оба автомата через `set_fsm()`. Для примера нужны два свободных слота таймеров (`FSM_TIMER_COUNT`). Если один таймер создать не удалось, код отменяет второй.'
      ],
      {code: `const fsm_duration_t period = fsm_duration_from_ms(100U);
const fsm_events_t sample = to_events_set(Sample);

const fsm_timer_id_t temp = add_periodical_timer_after(
    FSM_Temperature, fsm_duration_from_ms(25U), period, sample);
const fsm_timer_id_t pressure = add_periodical_timer_after(
    FSM_Pressure, fsm_duration_from_ms(75U), period, sample);

if ((fsm_timer_is_valid(temp) == 0U)
    || (fsm_timer_is_valid(pressure) == 0U))
{
    (void)remove_timer(temp);
    (void)remove_timer(pressure);
    on_timer_error();
}`},
      {heading: ['Cancelling a timer', 'Как отменить таймер']},
      [
        'Keep the handle returned at creation and pass it to `remove_timer()` to stop future events. A one-shot frees its slot when the dispatcher posts the event. A periodic timer keeps the same handle across periods.',
        'Сохраните дескриптор, полученный при запуске, и передайте его в `remove_timer()` для отмены. Слот разового таймера освобождается при постановке события. Периодический таймер сохраняет свой дескриптор после каждого срабатывания.'
      ],
      [
        'Cancelling a timer leaves any event already posted to the machine pending. For example, if a reply and its timeout arrive in the same pass, the machine needs to decide which to handle first.',
        'Отмена таймера не снимает уже поставленное событие. Например, если в одном проходе пришли и ответ, и тайм-аут, автомату нужно решить, какое событие обработать первым.'
      ]
    ],
    links: [
      ['#fsm_duration_from_ms', 'Milliseconds to ticks →', 'Перевод миллисекунд в тики →'],
      ['#remove_timers', 'Cancel all timers for a machine →', 'Отмена всех таймеров автомата →'],
      [['../contract/#kaos-srs-005', '../contract/?lang=ru#kaos-srs-005'], 'Timer contract →', 'Контракт таймеров →']
    ]
  }
];

// Use percentage positions so the state labels stay readable on narrow screens.
function blinkDiagram() {
  const ms = text('ms', 'мс');
  const hz = text('Hz', 'Гц');
  return `<figure class="blink-graph">
    <svg role="img" aria-labelledby="blink-title" aria-describedby="blink-desc">
      <title id="blink-title">${text('Button and LED state transitions', 'Переходы автоматов кнопки и светодиода')}</title>
      <desc id="blink-desc">${text(
        'FSM_Button starts in RELEASED. SampleButton reads KEY0 every 10 ms. Three consecutive low readings enter PRESSED and send ButtonPressed. Three high readings return to RELEASED. FSM_Blink starts in SLOW at 1 Hz. Each ButtonPressed switches between SLOW and FAST at 5 Hz. BlinkTick arrives every 100 ms and leaves the speed unchanged.',
        'FSM_Button начинает с RELEASED. По событию SampleButton каждые 10 мс автомат опрашивает KEY0. Три низких уровня подряд переводят его в PRESSED и вызывают отправку ButtonPressed. Три высоких уровня возвращают его в RELEASED. FSM_Blink начинает с SLOW (1 Гц). Каждое событие ButtonPressed переключает режим между SLOW и FAST (5 Гц). Событие BlinkTick приходит каждые 100 мс и сохраняет выбранную частоту.'
      )}</desc>
      <defs>
        <marker id="blink-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0 0L8 4L0 8Z" fill="var(--accent)"/>
        </marker>
        <marker id="blink-start" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M0 0L8 4L0 8Z" fill="var(--ink)"/>
        </marker>
        <g id="blink-lane">
          <rect fill="var(--code)" stroke="var(--line)" stroke-width="1" x=".25%" y="1" width="99.5%" height="126" rx="9"/>
          <rect fill="var(--bg)" stroke="var(--accent)" stroke-width="1.3" x="10%" y="52" width="26%" height="56" rx="7"/>
          <rect fill="var(--bg)" stroke="var(--accent)" stroke-width="1.3" x="68%" y="52" width="26%" height="56" rx="7"/>
          <circle cx="4%" cy="80" r="4" fill="var(--ink)"/>
          <line x1="4%" x2="10%" y1="80" y2="80" stroke="var(--ink)" marker-end="url(#blink-start)"/>
        </g>
      </defs>
      <use href="#blink-lane"/>
      <text class="machine" x="3.5%" y="25">FSM_Button</text>
      <text class="timer" x="96.5%" y="25">SampleButton · 10 ${ms}</text>
      <text class="name" x="23%" y="85">RELEASED</text>
      <text class="name" x="81%" y="85">PRESSED</text>
      <text x="52%" y="53">3 × HIGH</text>
      <line class="transition" x1="68%" x2="36%" y1="63" y2="63"/>
      <text x="52%" y="88">3 × LOW</text>
      <line class="transition" x1="36%" x2="68%" y1="98" y2="98"/>
      <g transform="translate(0 174)">
        <use href="#blink-lane"/>
        <text class="machine" x="3.5%" y="25">FSM_Blink</text>
        <text class="timer" x="96.5%" y="25">BlinkTick · 100 ${ms}</text>
        <text class="name" x="23%" y="76">SLOW</text>
        <text x="23%" y="95">1 ${hz}</text>
        <text class="name" x="81%" y="76">FAST</text>
        <text x="81%" y="95">5 ${hz}</text>
        <line class="transition" x1="36%" x2="68%" y1="63" y2="63"/>
        <text class="event" x="52%" y="85">ButtonPressed</text>
        <line class="transition" x1="68%" x2="36%" y1="98" y2="98"/>
      </g>
      <circle cx="52%" cy="98" r="3.5" fill="var(--accent)"/>
      <line class="transition" x1="52%" x2="52%" y1="98" y2="174" stroke-dasharray="4 4"/>
      <text class="event" x="52%" dx="12" y="155" text-anchor="start">ButtonPressed</text>
    </svg>
  </figure>`;
}

// Keep time proportional to width and text at a readable size on narrow screens.
function timerTimeline({id, title, ticks, rows, caption, firstDue, showDrift}) {
  const ms = text('ms', 'мс');
  const end = ticks[ticks.length - 1];
  const x = time => (8 + 84 * time / end) + '%';
  const description = rows.map(row => local(row.name) + ' — ' + row.times.join(', ') + ' ' + ms + '.');
  const lane = ({name, times}, index) => {
    const [first, second] = times;
    const color = index === 0 ? 'var(--accent)' : 'var(--type)';
    const marker = index === 0 ? 'circle' : 'diamond';
    let annotation;
    if (firstDue !== undefined) {
      annotation = `<circle cx="${x(firstDue)}" cy="37" r="4" stroke="var(--muted)" fill="var(--bg)"/>
        <line x1="${x(first)}" x2="${x(second)}" y1="37" y2="37" stroke="${color}"/>
        <text x="${x((first + second) / 2)}" y="27">${second - first} ${ms}</text>`;
    } else if (showDrift) {
      annotation = times.map((time, i) => {
        const planned = rows[0].times[i];
        if (time === planned) return '';
        return `<line x1="${x(planned)}" x2="${x(time)}" y1="37" y2="37" stroke="var(--orange)" stroke-width="3"/>
          <text x="${x((planned + time) / 2)}" y="27" fill="var(--orange)">+${time - planned} ${ms}</text>`;
      }).join('');
    } else {
      annotation = `<text x="92%" y="0" text-anchor="end">delay = ${first} ${ms}</text>`;
    }
    return `<g transform="translate(0 ${19 + 91 * index})" fill="${color}">
      <text x="8%" y="0" text-anchor="start" class="lane-name">${local(name)}</text>
      <line x1="8%" x2="92%" y1="37" y2="37" stroke="var(--line)"/>
      ${annotation}
      ${times.map(time => `
        <use href="#${id}-${marker}" x="${x(time)}" y="37"/>
        <text x="${x(time)}" y="59" font-weight="650">${time}</text>`).join('')}
    </g>`;
  };
  return `<figure class="timer-timeline">
    <svg role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
      <title id="${id}-title">${local(title)}</title>
      <desc id="${id}-desc">${description.join(' ')}</desc>
      <defs>
        <circle id="${id}-circle" r="5"/>
        <path id="${id}-diamond" d="M0 -6L6 0L0 6L-6 0Z"/>
      </defs>
      ${ticks.map(time => `
        <g stroke="var(--line)" stroke-width="1" stroke-dasharray="3 4">
          <line x1="${x(time)}" x2="${x(time)}" y1="47" y2="86"/>
          <line x1="${x(time)}" x2="${x(time)}" y1="138" y2="177"/>
        </g>
        <text x="${x(time)}" y="194">${time}${showDrift && time !== end ? '' : ' ' + ms}</text>`).join('')}
      ${rows.map(lane).join('')}
    </svg>
    <figcaption>${local(caption)}</figcaption>
  </figure>`;
}
