// Text pairs are [English, Russian]. Check signatures with _sync.py.
const reference = [
  {
    "id": "start_fsm",
    "group": "kernel",
    "signature": "void start_fsm(void);",
    "summary": [
      "Initialize the kernel and its time source.",
      "Инициализирует ядро и источник времени."
    ],
    "context": ["Outside the dispatcher", "Вне диспетчера"],
    "cost": "O(N + T)",
    "irq": [
      "Enable event sources after initialization. Resetting the state machine table and profiling data uses a critical section.",
      "Включайте источники событий после инициализации. Сброс таблицы автоматов и профиля проходит в критической секции."
    ],
    "params": {},
    "returns": [],
    "note": [
      "Call before registering any state machine or creating timers. A restart clears registrations, pending events, timers and profiling data. Application buffers retain their contents.",
      "Вызовите до регистрации автоматов и создания таймеров. Повторный вызов удаляет регистрации, события и таймеры, сбрасывает профиль. Данные в буферах приложения сохраняются."
    ],
    "example": "start_fsm();\nif (set_fsm(FSM_Sensor, sensor_step) == NULL)\n{\n    return;\n}\n(void)append_event(FSM_Sensor, Sample);\nmain_fsm();",
    "see": ["set_fsm", "main_fsm"],
    "srs": "001"
  },
  {
    "id": "main_fsm",
    "group": "kernel",
    "signature": "void main_fsm(void);",
    "summary": [
      "Run the dispatcher after the application has registered its state machines.",
      "Запускает диспетчер после регистрации автоматов."
    ],
    "context": ["Single caller", "Один вызывающий контекст"],
    "cost": "O(N + T)",
    "irq": [
      "The port protects event capture. The dispatcher releases that protection before invoking a callback.",
      "Порт защищает выборку событий. Перед вызовом автомата диспетчер снимает эту защиту."
    ],
    "params": {},
    "returns": [],
    "note": [
      "Each pass calls `fsm_loop_service()`, checks timers, then visits slots in ascending ID order. It takes and clears each pending mask. Only a nonempty mask triggers a callback. Events posted after that step wait for the next pass. In firmware the loop runs indefinitely. Never enter it recursively.",
      "В каждом проходе диспетчер вызывает `fsm_loop_service()`, проверяет таймеры и обходит слоты по возрастанию ID. Он забирает и очищает маску каждого автомата. Обработчик вызывается только при непустой маске. События, поступившие после выборки, ждут следующего прохода. В прошивке цикл бесконечный. Рекурсивный вызов запрещён."
    ],
    "example": "start_fsm();\nif (set_fsm(FSM_Sensor, sensor_step) == NULL)\n{\n    return;\n}\n(void)append_event(FSM_Sensor, Sample);\nmain_fsm();",
    "see": ["start_fsm", "fsm_loop_service", "fsm_test_run_once"],
    "srs": "001"
  },
  {
    "id": "fsm_loop_service",
    "group": "kernel",
    "signature": "void fsm_loop_service(void);",
    "summary": [
      "Run a short application hook at the start of every dispatcher pass.",
      "Выполняет короткий шаг приложения в начале каждого прохода диспетчера."
    ],
    "context": ["Dispatcher hook", "Вызов диспетчером"],
    "cost": "O(1)",
    "irq": [
      "The dispatcher enters the hook without masking interrupts. Do not call it from an ISR.",
      "Диспетчер не маскирует прерывания перед вызовом. Не вызывайте функцию из IRQ."
    ],
    "params": {},
    "returns": [],
    "note": [
      "The default weak function does nothing. Define your own implementation to sample an input without waiting. The cost shown applies to the default implementation. Keep the hook bounded even when no events are pending.",
      "По умолчанию функция пустая. Определите её в приложении, например для проверки входа без ожидания. Сложность указана для пустой реализации. Время работы должно быть ограничено даже при отсутствии событий."
    ],
    "example": "void fsm_loop_service(void)\n{\n    if (sample_requested())\n    {\n        (void)append_event(FSM_Sensor, Sample);\n    }\n}",
    "see": ["main_fsm", "append_event"],
    "srs": "002"
  },
  {
    "id": "set_fsm",
    "group": "machines",
    "signature": "fsm_t set_fsm(fsm_id_t fsm, fsm_t callback);",
    "summary": [
      "Register a callback and start the state machine in state zero.",
      "Регистрирует обработчик и устанавливает начальное состояние автомата в ноль."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(T)",
    "irq": [
      "The port protects the slot update. Timer removal runs outside the critical section.",
      "Порт защищает изменение слота. Удаление таймеров выполняется вне критической секции."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."],
      "callback": ["A non-null `fsm_t` function that performs one bounded step and returns the next state.", "Функция типа `fsm_t`, которая выполняет один ограниченный по времени шаг и возвращает следующее состояние. Указатель должен быть ненулевым."]
    },
    "returns": [
      ["`fsm_t`", "Previous callback, or the kernel’s no-op callback for an unused slot.", "Предыдущий обработчик или пустая функция ядра для свободного слота."],
      ["`NULL`", "Invalid ID, null callback or missing initialization.", "Неверный ID, нулевой указатель на обработчик или ядро ещё не инициализировано."]
    ],
    "note": [
      "Re-registering a slot discards its state, pending events and timers, even if the callback is unchanged. A callback must not replace itself. Registration alone does not trigger a call.",
      "Повторная регистрация сбрасывает состояние, события и таймеры слота, даже если обработчик тот же. Обработчику запрещено заменять себя. Для первого вызова нужно событие."
    ],
    "example": "if (set_fsm(FSM_Sensor, sensor_step) == NULL)\n{\n    return;\n}\n(void)append_event(FSM_Sensor, Sample);",
    "see": ["start_fsm", "append_event", "remove_fsm"],
    "srs": "004"
  },
  {
    "id": "remove_fsm",
    "group": "machines",
    "signature": "fsm_t remove_fsm(fsm_id_t fsm);",
    "summary": [
      "Remove a state machine and cancel all its timers.",
      "Удаляет автомат и отменяет все его таймеры."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(T)",
    "irq": [
      "The port protects the slot update. Timer removal runs outside the critical section.",
      "Порт защищает изменение слота. Удаление таймеров выполняется вне критической секции."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."]
    },
    "returns": [
      ["`fsm_t`", "Previous callback, or the kernel’s no-op callback if the slot was already unused.", "Предыдущий обработчик или пустая функция ядра, если слот уже был свободен."],
      ["`NULL`", "Invalid ID or missing initialization.", "Неверный ID или ядро ещё не инициализировано."]
    ],
    "note": [
      "A callback can remove itself. Its timers are cancelled immediately, but the callback keeps running until it returns. The dispatcher then ignores the returned state and clears any pending events for that slot.",
      "Автомат может удалить себя. Таймеры отменяются сразу, а обработчик продолжает работу до возврата. Затем диспетчер игнорирует возвращённое состояние и очищает ожидающие события слота."
    ],
    "example": "fsm_t previous = remove_fsm(FSM_Sensor);\nif (previous == NULL)\n{\n    return;\n}",
    "see": ["set_fsm", "remove_timers", "remove_events"],
    "srs": "004"
  },
  {
    "id": "get_fsm_state",
    "group": "machines",
    "signature": "fsm_status_t get_fsm_state(fsm_id_t fsm, uint32_t *state);",
    "summary": [
      "Read the state stored in a state machine slot.",
      "Читает состояние, сохранённое в слоте автомата."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. Call from the main context.",
      "Прерывания не маскируются. Вызывайте из основного контекста."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."],
      "state": ["Pointer to a writable `uint32_t` object.", "Указатель на доступную для записи переменную `uint32_t`."]
    },
    "returns": [
      ["`FSM_STATUS_OK`", "The state was written to `*state`.", "Состояние записано в `*state`."],
      ["`FSM_STATUS_INVALID_FSM`", "The ID is outside the state machine table.", "Идентификатор выходит за границы таблицы автоматов."],
      ["`FSM_STATUS_NULL_ARGUMENT`", "The output pointer is `NULL`.", "Передан нулевой указатель для результата."]
    ],
    "note": [
      "The dispatcher stores the next state only after the callback returns. A value of zero can also indicate an unused slot.",
      "Диспетчер сохраняет новое состояние только после возврата из обработчика. Нулевое состояние возможно и у свободного слота."
    ],
    "example": "uint32_t current;\nif (get_fsm_state(FSM_Sensor, &current) == FSM_STATUS_OK)\n{\n    show_state(current);\n}",
    "see": ["set_fsm", "remove_fsm"],
    "srs": "004"
  },
  {
    "id": "append_event",
    "group": "events",
    "signature": "fsm_status_t append_event(fsm_id_t fsm, fsm_event_t event);",
    "summary": [
      "Post a single event to a state machine. The dispatcher runs the callback later.",
      "Ставит одно событие указанному автомату. Диспетчер вызовет обработчик позже."
    ],
    "context": ["Main or IRQ", "Основной контекст и IRQ"],
    "cost": "O(1)",
    "irq": [
      "The only kernel function allowed in an interrupt handler. Depending on the port, it uses an atomic operation, a critical section or a single-bit write.",
      "Из прерывания разрешено вызывать только эту функцию ядра. В зависимости от порта она использует атомарную операцию, критическую секцию или аппаратную запись одного бита."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."],
      "event": ["A single event number from `fsm_instance.h`.", "Номер одного события из `fsm_instance.h`."]
    },
    "returns": [
      ["`FSM_STATUS_OK`", "The pending bit is set. The call does not check whether a callback is registered.", "Бит установлен. Функция не проверяет наличие зарегистрированного обработчика."],
      ["`FSM_STATUS_INVALID_FSM`", "The ID is outside the state machine table.", "Идентификатор выходит за границы таблицы автоматов."],
      ["`FSM_STATUS_INVALID_EVENT`", "The event number is outside the configured range.", "Номер события выходит за заданный диапазон."]
    ],
    "note": [
      "Posting the same event twice before dispatch sets just one bit. To retain every frame, store frames in a synchronized buffer and signal that data is ready.",
      "Если до выборки дважды поставить одно событие, автомат получит его один раз. Чтобы сохранить каждый кадр, складывайте кадры в буфер с синхронизацией доступа, а событием сообщайте о готовности данных."
    ],
    "example": "void uart_tx_complete(void)\n{\n    (void)append_event(FSM_Uart, TxComplete);\n}",
    "see": ["have_event", "remove_event", "remove_events", "fsm_id_t", "fsm_event_t"],
    "srs": "003"
  },
  {
    "id": "remove_event",
    "group": "events",
    "signature": "fsm_status_t remove_event(fsm_id_t fsm, fsm_event_t event);",
    "summary": [
      "Clear one pending event for a state machine.",
      "Снимает одно ожидающее событие автомата."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(1)",
    "irq": [
      "Uses an atomic operation or a port critical section. Call from the main context.",
      "Используется атомарная операция или критическая секция порта. Вызывайте из основного контекста."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."],
      "event": ["A single event number from `fsm_instance.h`.", "Номер одного события из `fsm_instance.h`."]
    },
    "returns": [
      ["`FSM_STATUS_OK`", "The bit was cleared or was already clear.", "Бит сброшен или уже был равен нулю."],
      ["`FSM_STATUS_INVALID_FSM`", "The ID is outside the state machine table.", "Идентификатор выходит за границы таблицы автоматов."],
      ["`FSM_STATUS_INVALID_EVENT`", "The event number is outside the configured range.", "Номер события выходит за заданный диапазон."]
    ],
    "note": [
      "Clearing a pending bit does not change the event mask already passed to a running callback. An interrupt may post the event again.",
      "Снятие события не меняет маску, которую обработчик уже получил при вызове. Прерывание может снова поставить событие."
    ],
    "example": "(void)remove_event(FSM_Sensor, Sample);",
    "see": ["remove_events", "append_event", "remove_timer"],
    "srs": "003"
  },
  {
    "id": "remove_events",
    "group": "events",
    "signature": "fsm_status_t remove_events(fsm_id_t fsm);",
    "summary": [
      "Clear all pending events for one state machine.",
      "Снимает все ожидающие события одного автомата."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(1)",
    "irq": [
      "Uses an atomic operation or a port critical section. Call from the main context.",
      "Используется атомарная операция или критическая секция порта. Вызывайте из основного контекста."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."]
    },
    "returns": [
      ["`FSM_STATUS_OK`", "The pending mask was cleared, even if it was already empty.", "Маска ожидающих событий очищена. Пустая маска тоже допустима."],
      ["`FSM_STATUS_INVALID_FSM`", "The ID is outside the state machine table.", "Идентификатор выходит за границы таблицы автоматов."]
    ],
    "note": [
      "The state machine retains its state and timers. A timer can post a new event when it expires. The current callback keeps the mask it already received.",
      "Состояние автомата и таймеры сохраняются. При срабатывании таймер может снова поставить событие. Текущий обработчик сохраняет полученную маску."
    ],
    "example": "remove_timers(FSM_Sensor);\n(void)remove_events(FSM_Sensor);",
    "see": ["remove_event", "remove_timers", "remove_fsm"],
    "srs": "003"
  },
  {
    "id": "have_event",
    "group": "events",
    "signature": "static inline uint32_t have_event(fsm_events_t events, fsm_event_t event);",
    "summary": [
      "Test whether an event is present in a mask.",
      "Проверяет наличие события в маске."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. Call from the main context.",
      "Прерывания не маскируются. Вызывайте из основного контекста."
    ],
    "params": {
      "events": ["Event mask to check.", "Проверяемая маска событий."],
      "event": ["A single event number from `fsm_instance.h`.", "Номер одного события из `fsm_instance.h`."]
    },
    "returns": [
      ["`1`", "The event bit is set.", "Бит события установлен."],
      ["`0`", "The bit is clear or the event number is invalid.", "Бит сброшен или номер события недопустим."]
    ],
    "note": [
      "The result is always `0` or `1`. The mask stays unchanged, so you can check several events in one callback.",
      "Результат всегда равен `0` или `1`. Маска остаётся прежней, поэтому в одном обработчике можно проверить несколько событий."
    ],
    "example": "if (have_event(events, Sample) != 0U)\n{\n    start_conversion();\n}",
    "see": ["to_events_set", "fsm_events_is_empty", "append_event"],
    "srs": "003"
  },
  {
    "id": "to_events_set",
    "group": "events",
    "signature": "static inline fsm_events_t to_events_set(fsm_event_t event);",
    "summary": [
      "Build a one-bit mask from an event number.",
      "Создаёт маску с одним битом по номеру события."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. Call from the main context.",
      "Прерывания не маскируются. Вызывайте из основного контекста."
    ],
    "params": {
      "event": ["A single event number from `fsm_instance.h`.", "Номер одного события из `fsm_instance.h`."]
    },
    "returns": [
      ["`fsm_events_t`", "A mask with the bit for `event` set.", "Маска с установленным битом события `event`."],
      ["`FSM_EVENTS_NONE`", "The event number is out of range.", "Номер события выходит за допустимый диапазон."]
    ],
    "note": [
      "Timer functions accept masks. Pass a single event number directly to `append_event()`.",
      "Таймеры принимают маски. В `append_event()` передавайте непосредственно номер события."
    ],
    "example": "fsm_events_t mask = to_events_set(Sample);\nfsm_timer_id_t timer = add_timer(FSM_Sensor, fsm_duration_from_ms(25U), mask);\nif (fsm_timer_is_valid(timer) == 0U)\n{\n    on_timer_error();\n}",
    "see": ["fsm_events_union", "add_timer", "append_event"],
    "srs": "003"
  },
  {
    "id": "fsm_events_union",
    "group": "events",
    "signature": "static inline fsm_events_t fsm_events_union(fsm_events_t left, fsm_events_t right);",
    "summary": [
      "Combine two event masks using bitwise OR.",
      "Объединяет две маски событий побитовым ИЛИ."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. Call from the main context.",
      "Прерывания не маскируются. Вызывайте из основного контекста."
    ],
    "params": {
      "left": ["First event mask.", "Первая маска событий."],
      "right": ["Second event mask.", "Вторая маска событий."]
    },
    "returns": [
      ["`fsm_events_t`", "A mask containing every bit set in either input.", "Маска со всеми битами, установленными хотя бы в одном аргументе."]
    ],
    "note": [
      "Combining masks does not post events. Out-of-range bits are preserved.",
      "Объединение масок не ставит события автомату. Недопустимые биты сохраняются."
    ],
    "example": "fsm_events_t mask = fsm_events_union(events, to_events_set(Sample));\nif (fsm_events_are_valid(mask) == 0U)\n{\n    return;\n}",
    "see": ["to_events_set", "fsm_events_are_valid", "add_timer"],
    "srs": "003"
  },
  {
    "id": "fsm_events_is_empty",
    "group": "events",
    "signature": "static inline uint32_t fsm_events_is_empty(fsm_events_t events);",
    "summary": [
      "Check whether all bits in a mask are clear.",
      "Проверяет, все ли биты маски сброшены."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. Call from the main context.",
      "Прерывания не маскируются. Вызывайте из основного контекста."
    ],
    "params": {
      "events": ["Event mask to check.", "Проверяемая маска событий."]
    },
    "returns": [
      ["`1`", "The mask is empty.", "Маска пуста."],
      ["`0`", "At least one bit is set.", "Установлен хотя бы один бит."]
    ],
    "note": [
      "Timer creation rejects an empty mask. For a mask assembled by application code, also check that all bits are in range.",
      "Создать таймер с пустой маской нельзя. Если приложение формирует маску самостоятельно, проверьте также допустимость установленных битов."
    ],
    "example": "if (fsm_events_is_empty(events) != 0U)\n{\n    return;\n}",
    "see": ["fsm_events_are_valid", "have_event", "add_timer"],
    "srs": "003"
  },
  {
    "id": "fsm_events_are_valid",
    "group": "events",
    "signature": "static inline uint32_t fsm_events_are_valid(fsm_events_t events);",
    "summary": [
      "Check whether every set bit corresponds to a configured event.",
      "Проверяет, соответствуют ли все установленные биты объявленным событиям."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. Call from the main context.",
      "Прерывания не маскируются. Вызывайте из основного контекста."
    ],
    "params": {
      "events": ["Event mask to check.", "Проверяемая маска событий."]
    },
    "returns": [
      ["`1`", "All set bits are below `FSM_EVENT_COUNT`. An empty mask is valid.", "Номера всех установленных битов меньше `FSM_EVENT_COUNT`. Пустая маска допустима."],
      ["`0`", "At least one bit is outside the configured range.", "Хотя бы один бит выходит за допустимый диапазон."]
    ],
    "note": [
      "Use both validity and nonempty checks before passing a mask to a timer.",
      "Для таймера одной этой проверки недостаточно. У маски должен быть установлен хотя бы один бит."
    ],
    "example": "if (fsm_events_are_valid(events) == 0U || fsm_events_is_empty(events) != 0U)\n{\n    return;\n}",
    "see": ["fsm_events_is_empty", "fsm_events_union", "add_timer"],
    "srs": "003"
  },
  {
    "id": "add_timer",
    "group": "timers",
    "signature": "fsm_timer_id_t add_timer(fsm_id_t fsm, fsm_duration_t delay, fsm_events_t events);",
    "summary": [
      "Schedules a one-shot timer for a state machine.",
      "Запускает одноразовый таймер для автомата."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(⌈T/32⌉)",
    "irq": [
      "Call outside IRQ handlers. The port controls IRQ masking while reading the clock.",
      "Вызывайте вне обработчиков прерываний. Маскирование IRQ при чтении часов зависит от порта."
    ],
    "params": {
      "fsm": ["ID of the registered state machine that will receive the events.", "ID зарегистрированного автомата, которому предназначены события."],
      "delay": ["Positive delay in logical ticks. The initial delay plus the ticks since the last dispatcher sample must fit in `uint32_t`.", "Положительная задержка в логических тиках. Сумма начальной задержки и числа тиков с последнего отсчёта диспетчера должна помещаться в `uint32_t`."],
      "events": ["Valid, nonempty event mask to post on expiry.", "Допустимая непустая маска событий для постановки при срабатывании."]
    },
    "returns": [
      ["`fsm_timer_id_t`", "Keep the handle to cancel the timer before the dispatcher processes its expiry.", "Сохраните дескриптор для отмены таймера до обработки срабатывания диспетчером."],
      ["`FSM_TIMER_INVALID_ID`", "An argument was invalid, the recipient was unregistered, the initial delay exceeded its limit, or no slot was available.", "Ошибка в аргументах, автомат не зарегистрирован, превышен предел начальной задержки или нет доступного слота."]
    ],
    "note": [
      "The dispatcher posts the mask and frees the slot. Rearming from the callback starts a new delay at that call, so lateness can accumulate. For a fixed schedule use `add_periodical_timer()`.",
      "Диспетчер ставит маску событий и освобождает слот. При перезапуске из обработчика задержка отсчитывается заново, поэтому опоздания могут накапливаться. Для постоянного периода используйте `add_periodical_timer()`."
    ],
    "example": "fsm_timer_id_t timer = add_timer(\n    FSM_Sensor, fsm_duration_from_ms(50U), to_events_set(Sample));\n\nif (fsm_timer_is_valid(timer) == 0U)\n{\n    on_timer_error();\n}",
    "see": ["fsm_duration_from_ms", "to_events_set", "fsm_timer_is_valid", "remove_timer", "add_periodical_timer", "add_timers", "FSM_TIMER_COUNT"],
    "srs": "005"
  },
  {
    "id": "add_periodical_timer",
    "group": "timers",
    "signature": "fsm_timer_id_t add_periodical_timer(fsm_id_t fsm, fsm_duration_t period, fsm_events_t events);",
    "summary": [
      "Starts a periodic timer with its first expiry one period from now.",
      "Запускает периодический таймер с первым срабатыванием через один период."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(⌈T/32⌉)",
    "irq": [
      "Call outside IRQ handlers. The port controls IRQ masking while reading the clock.",
      "Вызывайте вне обработчиков прерываний. Маскирование IRQ при чтении часов зависит от порта."
    ],
    "params": {
      "fsm": ["ID of the registered state machine that will receive the events.", "ID зарегистрированного автомата, которому предназначены события."],
      "period": ["Positive interval, also used as the initial delay. The initial delay plus the ticks since the last dispatcher sample must fit in `uint32_t`.", "Положительный интервал, который задаёт и начальную задержку. Сумма начальной задержки и числа тиков с последнего отсчёта диспетчера должна помещаться в `uint32_t`."],
      "events": ["Valid, nonempty event mask to post on expiry.", "Допустимая непустая маска событий для постановки при срабатывании."]
    },
    "returns": [
      ["`fsm_timer_id_t`", "The handle stays valid across expirations.", "Дескриптор сохраняется при каждом срабатывании."],
      ["`FSM_TIMER_INVALID_ID`", "An argument was invalid, the recipient was unregistered, the initial delay exceeded its limit, or no slot was available.", "Ошибка в аргументах, автомат не зарегистрирован, превышен предел начальной задержки или нет доступного слота."]
    ],
    "note": [
      "If the dispatcher misses several deadlines, it posts the mask once and advances to the next future deadline on the original schedule. With a 10-tick period, a first check after 25 ticks leaves the next deadline at tick 30 from timer creation.",
      "Если диспетчер пропустил несколько сроков, он ставит маску один раз и сохраняет исходное расписание. При периоде 10 тиков и первой проверке через 25 тиков следующий срок наступит на 30-м тике от запуска таймера."
    ],
    "example": "fsm_timer_id_t timer = add_periodical_timer(\n    FSM_Sensor, fsm_duration_from_s(1U), to_events_set(Sample));\n\nif (fsm_timer_is_valid(timer) == 0U)\n{\n    on_timer_error();\n}",
    "see": ["add_periodical_timer_after", "add_timers", "fsm_timer_is_valid", "remove_timer", "add_timer", "FSM_TIMER_COUNT"],
    "srs": "005"
  },
  {
    "id": "add_periodical_timer_after",
    "group": "timers",
    "signature": "fsm_timer_id_t add_periodical_timer_after(fsm_id_t fsm, fsm_duration_t delay, fsm_duration_t period, fsm_events_t events);",
    "summary": [
      "Starts a periodic timer with an independent first delay.",
      "Запускает периодический таймер с отдельной задержкой первого срабатывания."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(⌈T/32⌉)",
    "irq": [
      "Call outside IRQ handlers. The port controls IRQ masking while reading the clock.",
      "Вызывайте вне обработчиков прерываний. Маскирование IRQ при чтении часов зависит от порта."
    ],
    "params": {
      "fsm": ["ID of the registered state machine that will receive the events.", "ID зарегистрированного автомата, которому предназначены события."],
      "delay": ["Positive delay from the clock sample taken during this call. The initial delay plus the ticks since the last dispatcher sample must fit in `uint32_t`.", "Положительная задержка от отсчёта времени внутри этого вызова. Сумма начальной задержки и числа тиков с последнего отсчёта диспетчера должна помещаться в `uint32_t`."],
      "period": ["Interval between scheduled expirations, from 1 to `UINT32_MAX` ticks.", "Интервал между плановыми срабатываниями от 1 до `UINT32_MAX` тиков."],
      "events": ["Valid, nonempty event mask to post on expiry.", "Допустимая непустая маска событий для постановки при срабатывании."]
    },
    "returns": [
      ["`fsm_timer_id_t`", "The same handle identifies the timer from the first delay through all later periods.", "Один дескриптор действует и во время начальной задержки, и во всех последующих периодах."],
      ["`FSM_TIMER_INVALID_ID`", "An argument was invalid, the recipient was unregistered, the initial delay exceeded its limit, or no slot was available.", "Ошибка в аргументах, автомат не зарегистрирован, превышен предел начальной задержки или нет доступного слота."]
    ],
    "note": [
      "Each call reads the clock separately. If the dispatcher misses several deadlines, it posts the mask once per overdue timer and keeps the original schedule.",
      "Каждый вызов читает часы отдельно. Если диспетчер пропустил несколько периодов, он ставит маску событий один раз и сохраняет исходное расписание таймера."
    ],
    "example": "const fsm_duration_t delay = fsm_duration_from_ms(25U);\nconst fsm_duration_t period = fsm_duration_from_ms(100U);\n\nfsm_timer_id_t timer = add_periodical_timer_after(\n    FSM_Sensor, delay, period, to_events_set(Sample));\n\nif (fsm_timer_is_valid(timer) == 0U)\n{\n    on_timer_error();\n}",
    "see": ["add_periodical_timer", "add_timers", "fsm_duration_from_ms", "fsm_timer_is_valid", "remove_timer", "FSM_TIMER_COUNT", "fsm_timer_id_t"],
    "srs": "005"
  },
  {
    "id": "add_timers",
    "group": "timers",
    "signature": "uint32_t add_timers(const fsm_timer_spec_t *rows, uint32_t count, fsm_timer_id_t *ids);",
    "summary": [
      "Starts a group of one-shot and periodic timers in any combination. The kernel reads the clock once during the call and counts every initial delay from that instant.",
      "Запускает группу разовых и периодических таймеров в любом сочетании. Во время вызова ядро один раз читает часы и от этого момента отсчитывает все начальные задержки."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(K + ⌈T/32⌉)",
    "irq": [
      "Call from the main context, including callbacks and `fsm_loop_service()`. Do not call from an IRQ handler.",
      "Вызывайте из основного контекста, в том числе из обработчика автомата или `fsm_loop_service()`. Вызов из IRQ запрещён."
    ],
    "params": {
      "rows": ["Array of `fsm_timer_spec_t` entries with a positive `delay` in each. Keep it unchanged until the call returns. The kernel retains no pointer to it.", "Массив описаний `fsm_timer_spec_t` с положительной задержкой `delay` в каждой строке. До возврата из функции его нельзя менять. Ядро не сохраняет указатель на массив."],
      "count": ["Number of timers, from 1 to `FSM_TIMER_COUNT`. Each needs one free slot.", "Число таймеров от 1 до `FSM_TIMER_COUNT`. Для каждого нужен один свободный слот."],
      "ids": ["Pass `NULL` or a writable array of `count` handles separate from `rows`. On success, `ids[i]` identifies the timer created from `rows[i]`.", "Передайте `NULL` или отдельный массив для записи `count` дескрипторов. При успехе `ids[i]` соответствует `rows[i]`."]
    },
    "returns": [
      ["`1`", "All timers started.", "Созданы все таймеры."],
      ["`0`", "Invalid arguments, an unregistered recipient, a delay out of range or too few free slots. No timers start. Existing timers and `ids` stay unchanged.", "Неверные аргументы, получатель не зарегистрирован, превышен предел задержки или не хватает слотов. Новых таймеров нет. Прежние таймеры и массив `ids` не изменились."]
    ],
    "note": [
      "Build the rows with `fsm_timer_once()` and `fsm_timer_periodical()`. If a periodic interval converts to zero ticks, the entire group fails. Each successful call creates new, independent timers. Cancel them individually with `remove_timer()`.",
      "Подготовьте строки с помощью `fsm_timer_once()` и `fsm_timer_periodical()`. Если период при пересчёте в тики дал ноль, ядро отклонит всю группу. Каждый успешный вызов создаёт новые независимые таймеры. Их можно отменять по отдельности через `remove_timer()`."
    ],
    "example": "static fsm_timer_id_t link_ids[2];\n\nstatic uint32_t start_monitor(void)\n{\n    const fsm_duration_t cycle = fsm_duration_from_ms(10U);\n    const fsm_duration_t timeout = fsm_duration_from_ms(160U);\n    const fsm_timer_spec_t rows[] = {\n        fsm_timer_periodical(FSM_Link, cycle, cycle, to_events_set(Poll)),\n        fsm_timer_once(FSM_Link, timeout, to_events_set(Timeout))\n    };\n\n    return add_timers(rows, 2U, link_ids);\n}",
    "see": ["fsm_timer_once", "fsm_timer_periodical", "fsm_timer_spec_t", "fsm_duration_from_ms", "remove_timer", "fsm_timer_id_t", "FSM_TIMER_COUNT"],
    "srs": "005"
  },
  {
    "id": "fsm_timer_once",
    "group": "timers",
    "signature": "static inline fsm_timer_spec_t fsm_timer_once(fsm_id_t fsm, fsm_duration_t delay, fsm_events_t events);",
    "summary": [
      "Describes a one-shot timer for `add_timers()`.",
      "Готовит описание разового таймера для `add_timers()`."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No clock read or slot allocation. The timer starts only when `add_timers()` succeeds.",
      "Функция не читает часы и не занимает слот. Таймер запустится только при успешном вызове `add_timers()`."
    ],
    "params": {
      "fsm": ["ID of the machine that will receive the events.", "ID автомата, которому предназначены события."],
      "delay": ["Positive delay in ticks from the common start.", "Положительная задержка в тиках от общего старта."],
      "events": ["Valid, nonempty event mask to post once.", "Допустимая непустая маска событий для однократной постановки."]
    },
    "returns": [
      ["`fsm_timer_spec_t`", "A row with `kind = FSM_TIMER_ONCE` and `period.ticks = 0`.", "Строка с `kind = FSM_TIMER_ONCE` и `period.ticks = 0`."]
    ],
    "note": [
      "`add_timers()` validates the row. A zero `delay` causes the entire group to fail. For a single one-shot timer, use `add_timer()`.",
      "Строку проверяет `add_timers()`. При нулевой задержке `delay` ядро отклонит всю группу. Для запуска одного разового таймера используйте `add_timer()`."
    ],
    "example": "const fsm_timer_spec_t watchdog = fsm_timer_once(\n    FSM_Link, fsm_duration_from_ms(160U), to_events_set(Timeout));",
    "see": ["add_timers", "fsm_timer_periodical", "fsm_timer_spec_t", "add_timer"],
    "srs": "005"
  },
  {
    "id": "fsm_timer_periodical",
    "group": "timers",
    "signature": "static inline fsm_timer_spec_t fsm_timer_periodical(fsm_id_t fsm, fsm_duration_t delay, fsm_duration_t period, fsm_events_t events);",
    "summary": [
      "Describes a periodic timer for `add_timers()`.",
      "Готовит описание периодического таймера для `add_timers()`."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No clock read or slot allocation. The timer starts only when `add_timers()` succeeds.",
      "Функция не читает часы и не занимает слот. Таймер запустится только при успешном вызове `add_timers()`."
    ],
    "params": {
      "fsm": ["ID of the machine that will receive the events.", "ID автомата, которому предназначены события."],
      "delay": ["Positive delay in ticks from the common start to the first deadline.", "Положительная задержка в тиках от общего старта до первого срока."],
      "period": ["Positive interval in ticks between deadlines. It may differ from `delay`.", "Положительный интервал в тиках между сроками. Может отличаться от `delay`."],
      "events": ["Valid, nonempty event mask to post on expiry.", "Допустимая непустая маска событий для постановки при срабатывании."]
    },
    "returns": [
      ["`fsm_timer_spec_t`", "A row with `kind = FSM_TIMER_PERIODICAL` and the supplied period.", "Строка с `kind = FSM_TIMER_PERIODICAL` и заданным периодом."]
    ],
    "note": [
      "The kind stays periodic even if the period converts to zero ticks. In that case `add_timers()` rejects the entire group. For a single timer, use `add_periodical_timer_after()`.",
      "Если период при пересчёте в тики дал ноль, тип таймера остаётся периодическим. В этом случае `add_timers()` отклонит всю группу. Для запуска одного таймера используйте `add_periodical_timer_after()`."
    ],
    "example": "const fsm_duration_t cycle = fsm_duration_from_ms(10U);\nconst fsm_timer_spec_t poll = fsm_timer_periodical(\n    FSM_Link, cycle, cycle, to_events_set(Poll));",
    "see": ["add_timers", "fsm_timer_once", "fsm_timer_spec_t", "add_periodical_timer_after"],
    "srs": "005"
  },
  {
    "id": "fsm_timer_is_valid",
    "group": "timers",
    "signature": "static inline uint32_t fsm_timer_is_valid(fsm_timer_id_t id);",
    "summary": [
      "Checks the structure of a timer handle.",
      "Проверяет формат дескриптора таймера."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "id": ["Handle returned by a timer creation function.", "Дескриптор, полученный при создании таймера."]
    },
    "returns": [
      ["`1`", "The slot index is in range and the generation is nonzero.", "Индекс слота в допустимом диапазоне, поколение ненулевое."],
      ["`0`", "Invalid slot index or zero generation, including `FSM_TIMER_INVALID_ID`.", "Недопустимый индекс слота или нулевое поколение, в том числе у `FSM_TIMER_INVALID_ID`."]
    ],
    "note": [
      "Check the result immediately after creation. The function never reads the timer pool, so a handle can still pass after cancellation, expiry of a one-shot timer, or a new `start_fsm()` call. Discard all handles after a reset or loss of kernel state.",
      "Проверяйте результат сразу после создания. Функция не обращается к таблице таймеров. После отмены, срабатывания одноразового таймера или повторного `start_fsm()` старый дескриптор всё ещё может пройти проверку. После сброса или утраты состояния ядра отбросьте все дескрипторы."
    ],
    "example": "fsm_timer_id_t timer = add_timer(\n    FSM_Sensor, fsm_duration_from_ms(20U), to_events_set(Sample));\n\nif (fsm_timer_is_valid(timer) == 0U)\n{\n    on_timer_error();\n}",
    "see": ["add_timer", "add_periodical_timer", "remove_timer", "fsm_timer_id_t"],
    "srs": "005"
  },
  {
    "id": "remove_timer",
    "group": "timers",
    "signature": "fsm_timer_result_t remove_timer(fsm_timer_id_t timer_id);",
    "summary": [
      "Cancels one active timer by its handle.",
      "Отменяет один активный таймер по дескриптору."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "timer_id": ["Handle returned when the timer was created.", "Дескриптор, полученный при создании таймера."]
    },
    "returns": [
      ["`FSM_TIMER_REMOVED`", "The active timer matched the handle and was removed.", "Активный таймер с этим дескриптором удалён."],
      ["`FSM_TIMER_NOT_FOUND`", "The handle was invalid, stale or referred to an inactive slot.", "Дескриптор недопустим, устарел или указывает на неактивный слот."]
    ],
    "note": [
      "Cancellation is possible until the dispatcher processes expiry, even after the deadline. An event already posted remains pending. Removing the earliest timer may cause one extra scan at its old deadline.",
      "Таймер можно отменить даже после наступления срока, пока диспетчер не обработал срабатывание. Уже поставленное событие остаётся в маске. Отмена ближайшего таймера может вызвать один лишний обход таблицы в прежний срок."
    ],
    "example": "if (remove_timer(timer) == FSM_TIMER_REMOVED)\n{\n    timer = FSM_TIMER_INVALID_ID;\n}",
    "see": ["remove_timers", "add_timers", "fsm_timer_is_valid", "remove_event"],
    "srs": "005"
  },
  {
    "id": "remove_timers",
    "group": "timers",
    "signature": "void remove_timers(fsm_id_t fsm);",
    "summary": [
      "Cancels every timer owned by one state machine.",
      "Отменяет все таймеры одного автомата."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(T)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "fsm": ["ID of the owner. An invalid ID or an unregistered slot has no effect.", "ID владельца. Если ID недопустим или автомат не зарегистрирован, функция ничего не меняет."]
    },
    "returns": [],
    "note": [
      "The function scans up to `FSM_TIMER_COUNT` slots. Pending events remain set. Removing or replacing a state machine also cancels its timers automatically.",
      "Функция просматривает до `FSM_TIMER_COUNT` слотов. Уже поставленные события сохраняются. При удалении или замене автомата ядро само отменяет его таймеры."
    ],
    "example": "remove_timers(FSM_Sensor);",
    "see": ["remove_timer", "remove_events", "remove_fsm", "set_fsm"],
    "srs": "005"
  },
  {
    "id": "fsm_duration_from_us",
    "group": "time",
    "signature": "static inline fsm_duration_t fsm_duration_from_us(uint32_t value);",
    "summary": [
      "Converts microseconds to a logical duration.",
      "Переводит микросекунды в логические тики."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "value": ["Number of microseconds.", "Число микросекунд."]
    },
    "returns": [
      ["`fsm_duration_t`", "Duration in logical ticks, rounded up to a whole tick.", "Длительность в логических тиках с округлением вверх до целого тика."],
      ["`.ticks == 0`", "The input was zero or the result exceeded `UINT32_MAX` ticks.", "Входное значение равно нулю или результат превысил `UINT32_MAX` тиков."]
    ],
    "note": [
      "At 100 kHz, 15 µs rounds up to 2 ticks. Starting partway through a tick can shorten the physical delay by up to one tick. Allow a margin if the minimum delay matters.",
      "При частоте 100 кГц 15 мкс округляются вверх до 2 тиков. Если таймер запущен внутри тика, физическая задержка может сократиться на величину до одного тика. Учитывайте это при задании минимальной задержки."
    ],
    "example": "const fsm_duration_t delay = fsm_duration_from_us(15U);\nif (delay.ticks == 0U)\n{\n    on_timer_error();\n}",
    "see": ["fsm_duration_from_ms", "fsm_duration_from_units", "add_timer"],
    "srs": "005"
  },
  {
    "id": "fsm_duration_from_ms",
    "group": "time",
    "signature": "static inline fsm_duration_t fsm_duration_from_ms(uint32_t value);",
    "summary": [
      "Converts milliseconds to a logical duration.",
      "Переводит миллисекунды в логические тики."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "value": ["Number of milliseconds.", "Число миллисекунд."]
    },
    "returns": [
      ["`fsm_duration_t`", "Duration in logical ticks, rounded up to a whole tick.", "Длительность в логических тиках с округлением вверх до целого тика."],
      ["`.ticks == 0`", "The input was zero or the result exceeded `UINT32_MAX` ticks.", "Входное значение равно нулю или результат превысил `UINT32_MAX` тиков."]
    ],
    "note": [
      "At 100 kHz, 100 ms equals 10,000 ticks. Conversion uses `FSM_TICK_FREQ_HZ`. Timer creation also checks the remaining range since the last dispatcher sample.",
      "При частоте 100 кГц 100 мс равны 10 000 тиков. Для пересчёта используется `FSM_TICK_FREQ_HZ`. При создании таймера ядро дополнительно учитывает время с последнего отсчёта диспетчера."
    ],
    "example": "const fsm_duration_t delay = fsm_duration_from_ms(100U);\nif (delay.ticks == 0U)\n{\n    on_timer_error();\n}",
    "see": ["fsm_duration_from_us", "fsm_duration_from_s", "add_periodical_timer"],
    "srs": "005"
  },
  {
    "id": "fsm_duration_from_s",
    "group": "time",
    "signature": "static inline fsm_duration_t fsm_duration_from_s(uint32_t value);",
    "summary": [
      "Converts seconds to a logical duration.",
      "Переводит секунды в логические тики."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "value": ["Number of seconds.", "Число секунд."]
    },
    "returns": [
      ["`fsm_duration_t`", "Duration in whole logical ticks.", "Длительность в целых логических тиках."],
      ["`.ticks == 0`", "The input was zero or the result exceeded `UINT32_MAX` ticks.", "Входное значение равно нулю или результат превысил `UINT32_MAX` тиков."]
    ],
    "note": [
      "The largest representable whole number of seconds is `UINT32_MAX / FSM_TICK_FREQ_HZ` using integer division. At 100 kHz, that is 42,949 seconds.",
      "Максимальное целое число секунд равно `UINT32_MAX / FSM_TICK_FREQ_HZ` при целочисленном делении. На частоте 100 кГц это 42 949 секунд."
    ],
    "example": "const fsm_duration_t delay = fsm_duration_from_s(1U);\nif (delay.ticks == 0U)\n{\n    on_timer_error();\n}",
    "see": ["fsm_duration_from_ms", "fsm_duration_from_units", "add_periodical_timer"],
    "srs": "005"
  },
  {
    "id": "fsm_duration_from_units",
    "group": "time",
    "signature": "static inline fsm_duration_t fsm_duration_from_units(uint32_t value, uint32_t units_per_second);",
    "summary": [
      "Converts a count of custom time units to a logical duration.",
      "Переводит длительность из заданных единиц времени в логические тики."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "value": ["Number of time units.", "Количество единиц времени."],
      "units_per_second": ["Number of those units per second, greater than zero.", "Число таких единиц в секунде, больше нуля."]
    },
    "returns": [
      ["`fsm_duration_t`", "Duration in logical ticks, rounded up to a whole tick.", "Длительность в логических тиках с округлением вверх до целого тика."],
      ["`.ticks == 0`", "Either argument was zero or the result exceeded `UINT32_MAX` ticks.", "Один из аргументов равен нулю или результат превысил `UINT32_MAX` тиков."]
    ],
    "note": [
      "The kernel computes `ceil(value × FSM_TICK_FREQ_HZ / units_per_second)` using 64-bit intermediate arithmetic. For example, 3 sample periods at 1,200 Hz span 2.5 ms.",
      "Ядро вычисляет `ceil(value × FSM_TICK_FREQ_HZ / units_per_second)` с 64-битными промежуточными значениями. Например, три периода дискретизации на частоте 1200 Гц занимают 2,5 мс."
    ],
    "example": "const fsm_duration_t delay = fsm_duration_from_units(3U, 1200U);\nif (delay.ticks == 0U)\n{\n    on_timer_error();\n}",
    "see": ["fsm_duration_from_us", "fsm_duration_from_ms", "fsm_duration_from_s"],
    "srs": "005"
  },
  {
    "id": "fsm_time_elapsed",
    "group": "time",
    "signature": "static inline fsm_duration_t fsm_time_elapsed(fsm_time_t since, fsm_time_t now);",
    "summary": [
      "Computes the duration between two timestamps from the same logical clock.",
      "Вычисляет длительность между двумя метками одних логических часов."
    ],
    "context": ["Value helper", "Работа со значениями"],
    "cost": "O(1)",
    "irq": [
      "No IRQ masking. The kernel contract excludes calls from interrupt handlers.",
      "Не маскирует IRQ. Контракт ядра запрещает вызов из прерывания."
    ],
    "params": {
      "since": ["Earlier timestamp.", "Начальная метка времени."],
      "now": ["Later timestamp.", "Конечная метка времени."]
    },
    "returns": [
      ["`fsm_duration_t`", "Elapsed ticks, computed as `now.ticks - since.ticks` modulo 2³².", "Число прошедших тиков, равное `now.ticks - since.ticks` по модулю 2³²."]
    ],
    "note": [
      "The interval must be shorter than 2³² ticks. Subtraction handles a counter wrap, but one full turn gives the same result as zero elapsed time. The same limit applies between consecutive dispatcher samples, starting at `start_fsm()`.",
      "Интервал должен быть меньше 2³² тиков. Вычитание учитывает переход счётчика через ноль. Полный оборот счётчика даёт такой же результат, как нулевой интервал. Тот же предел действует между отсчётами диспетчера, начиная со `start_fsm()`."
    ],
    "example": "const fsm_duration_t elapsed = fsm_time_elapsed(since, now);\nconst fsm_duration_t limit = fsm_duration_from_ms(50U);\n\nif (elapsed.ticks >= limit.ticks)\n{\n    on_timer_error();\n}",
    "see": ["fsm_duration_from_ms", "fsm_duration_from_units"],
    "srs": "005"
  },
  {
    "id": "fsm_profile_get_fsm",
    "group": "profile",
    "signature": "fsm_status_t fsm_profile_get_fsm(fsm_id_t fsm, fsm_profile_fsm_t *profile);",
    "summary": [
      "Read callback statistics for one state machine slot.",
      "Возвращает статистику вызовов обработчика для одного слота автомата."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(1)",
    "irq": [
      "The port protects the copy with a critical section.",
      "Порт защищает копирование критической секцией."
    ],
    "params": {
      "fsm": ["State machine ID in the range 0 to `FSM_LAST - 1`.", "Идентификатор автомата от 0 до `FSM_LAST - 1`."],
      "profile": ["Writable `fsm_profile_fsm_t` for the snapshot.", "Указатель на доступную для записи структуру `fsm_profile_fsm_t`."]
    },
    "returns": [
      ["`FSM_STATUS_OK`", "The snapshot was copied.", "Статистика скопирована."],
      ["`FSM_STATUS_INVALID_FSM`", "The ID is outside the state machine table.", "Идентификатор выходит за границы таблицы автоматов."],
      ["`FSM_STATUS_NULL_ARGUMENT`", "The output pointer is `NULL`.", "Передан нулевой указатель для результата."]
    ],
    "note": [
      "Requires `FSM_PROFILE_ENABLE=1`. The snapshot counts calls in `calls` and records `total_ticks` and `max_ticks` in port profiling units. Counters belong to the slot and survive callback replacement until `start_fsm()`.",
      "Требуется `FSM_PROFILE_ENABLE=1`. Поле `calls` содержит число вызовов. Поля `total_ticks` и `max_ticks` измеряются в отсчётах счётчика профилирования порта. Замена обработчика сохраняет статистику слота до следующего `start_fsm()`."
    ],
    "example": "#if FSM_PROFILE_ENABLE\nfsm_profile_fsm_t stats;\nif (fsm_profile_get_fsm(FSM_Sensor, &stats) == FSM_STATUS_OK)\n{\n    show_peak(stats.max_ticks);\n}\n#endif",
    "see": ["fsm_profile_get_system", "start_fsm", "FSM_PROFILE_ENABLE"],
    "srs": "006"
  },
  {
    "id": "fsm_profile_get_system",
    "group": "profile",
    "signature": "fsm_status_t fsm_profile_get_system(fsm_profile_system_t *profile);",
    "summary": [
      "Read dispatcher, timer and event statistics.",
      "Возвращает статистику диспетчера, таймеров и событий."
    ],
    "context": ["Main context", "Основной контекст"],
    "cost": "O(1)",
    "irq": [
      "The port protects the copy with a critical section.",
      "Порт защищает копирование критической секцией."
    ],
    "params": {
      "profile": ["Writable `fsm_profile_system_t` for the snapshot.", "Указатель на доступную для записи структуру `fsm_profile_system_t`."]
    },
    "returns": [
      ["`FSM_STATUS_OK`", "The snapshot was copied.", "Статистика скопирована."],
      ["`FSM_STATUS_NULL_ARGUMENT`", "The output pointer is `NULL`.", "Передан нулевой указатель для результата."]
    ],
    "note": [
      "Requires `FSM_PROFILE_ENABLE=1`. Check `peak_active_timers` against the pool size and `timer_allocation_failures` for slot exhaustion. Profiling adds overhead, so measured maxima do not guarantee firmware timing.",
      "Требуется `FSM_PROFILE_ENABLE=1`. Сравните `peak_active_timers` с размером пула. Счётчик `timer_allocation_failures` показывает число отказов из-за нехватки слотов. Профилирование добавляет накладные расходы, поэтому измеренные максимумы не гарантируют время работы прошивки."
    ],
    "example": "#if FSM_PROFILE_ENABLE\nfsm_profile_system_t stats;\nif (fsm_profile_get_system(&stats) == FSM_STATUS_OK)\n{\n    show_peak(stats.peak_active_timers);\n}\n#endif",
    "see": ["fsm_profile_get_fsm", "start_fsm", "FSM_PROFILE_ENABLE"],
    "srs": "006"
  },
  {
    "id": "fsm_test_run_once",
    "group": "profile",
    "signature": "void fsm_test_run_once(void);",
    "summary": [
      "Execute one complete dispatcher pass and return to the test.",
      "Выполняет один полный проход диспетчера и возвращает управление тесту."
    ],
    "context": ["Test builds only", "Только для тестов"],
    "cost": "O(N + T)",
    "irq": [
      "Call from the test owner outside the dispatcher. The selected port still protects event access.",
      "Вызывайте из основного кода теста вне диспетчера. Доступ к событиям защищает выбранный порт."
    ],
    "params": {},
    "returns": [],
    "note": [
      "Build the kernel and the test with `FSM_TEST_ENABLE=1`. In this mode `main_fsm()` also returns after one pass. The cost excludes application code. Never enable this mode in production firmware.",
      "Соберите ядро и тест с `FSM_TEST_ENABLE=1`. В этом режиме `main_fsm()` также завершается после одного прохода. Сложность указана без кода приложения. В рабочей прошивке этот режим запрещён."
    ],
    "example": "#if FSM_TEST_ENABLE\nstart_fsm();\nif (set_fsm(FSM_Sensor, sensor_step) == NULL)\n{\n    return;\n}\n(void)append_event(FSM_Sensor, Sample);\nfsm_test_run_once();\n#endif",
    "see": ["start_fsm", "main_fsm", "get_fsm_state", "FSM_TEST_ENABLE"],
    "srs": "006"
  },
  {
    "id": "fsm_id_t",
    "group": "types",
    "summary": [
      "An application-defined state machine ID. The dispatcher visits slots in ascending ID order.",
      "Идентификатор автомата. Диспетчер обходит слоты в порядке возрастания ID."
    ],
    "note": [
      "Declare consecutive IDs from zero in `fsm_instance.h`. `FSM_LAST` is the slot count. `FSM_INVALID_ID` equals `FSM_LAST` and lies outside the table.",
      "В `fsm_instance.h` перечислите ID подряд с нуля. `FSM_LAST` задаёт число слотов. Значение `FSM_INVALID_ID` равно `FSM_LAST` и лежит за пределами таблицы."
    ],
    "example": "typedef enum\n{\n    FSM_Uart,\n    FSM_Sensor,\n    FSM_LAST\n} fsm_id_t;",
    "see": ["set_fsm", "main_fsm", "fsm_event_t"],
    "srs": "001"
  },
  {
    "id": "fsm_event_t",
    "group": "types",
    "summary": [
      "An application-defined event number. Pass one number to `append_event()`.",
      "Номер события, заданный приложением. За один вызов `append_event()` передают один номер."
    ],
    "note": [
      "Declare consecutive values from zero in `fsm_instance.h`. `FSM_EVENT_COUNT` must be between 1 and 32. Use `to_events_set()` when an API expects a mask.",
      "Перечислите события в `fsm_instance.h` подряд с нуля. Допустимое значение `FSM_EVENT_COUNT` от 1 до 32. Для получения маски используйте `to_events_set()`."
    ],
    "example": "typedef enum\n{\n    TxComplete,\n    Sample,\n    FSM_EVENT_COUNT\n} fsm_event_t;",
    "see": ["append_event", "to_events_set", "fsm_events_t"],
    "srs": "003"
  },
  {
    "id": "fsm_t",
    "group": "types",
    "summary": [
      "A pointer to a state machine callback. It receives the current state and pending events, then returns the next state.",
      "Указатель на обработчик автомата. Обработчик получает текущее состояние и ожидающие события, а возвращает следующее состояние."
    ],
    "note": [
      "The initial state is zero. Keep each call short and bounded. Return control to the dispatcher while waiting for input.",
      "Начальное состояние равно нулю. Ограничьте длительность каждого вызова. На время ожидания данных верните управление диспетчеру."
    ],
    "example": "typedef uint32_t (*fsm_t)(uint32_t state, fsm_events_t events);",
    "see": ["set_fsm", "have_event", "get_fsm_state"],
    "srs": "002"
  },
  {
    "id": "fsm_events_t",
    "group": "types",
    "summary": [
      "A set of pending events represented by a 32-bit mask.",
      "Набор ожидающих событий в виде 32-битной маски."
    ],
    "note": [
      "`FSM_EVENTS_NONE` is the empty set. Bit `i` represents event number `i`. Multiple posts of a pending event share the same bit.",
      "`FSM_EVENTS_NONE` обозначает пустой набор. Бит `i` соответствует событию с номером `i`. Повторная постановка ожидающего события сохраняет тот же бит."
    ],
    "example": "typedef struct\n{\n    uint32_t mask;\n} fsm_events_t;",
    "see": ["fsm_event_t", "to_events_set", "fsm_events_union", "have_event"],
    "srs": "003"
  },
  {
    "id": "fsm_time_t",
    "group": "types",
    "summary": [
      "A timestamp read from the logical clock.",
      "Метка времени в логических тиках."
    ],
    "note": [
      "The counter wraps after 2³² ticks. Use `fsm_time_elapsed()` with two readings less than one full counter cycle apart.",
      "Счётчик оборачивается через 2³² тиков. Для `fsm_time_elapsed()` берите два отсчёта с интервалом меньше одного оборота."
    ],
    "example": "typedef struct\n{\n    uint32_t ticks;\n} fsm_time_t;",
    "see": ["fsm_time_elapsed", "fsm_duration_t", "FSM_TICK_FREQ_HZ"],
    "srs": "005"
  },
  {
    "id": "fsm_duration_t",
    "group": "types",
    "summary": [
      "A duration measured in logical ticks.",
      "Длительность интервала в логических тиках."
    ],
    "note": [
      "Initial delays and periodic intervals must be positive. A one-shot row in `fsm_timer_spec_t` has a zero period. Conversion helpers round up and return zero ticks for a zero duration or an unrepresentable result.",
      "Начальная задержка и интервал повторения должны быть положительными. У разового таймера в `fsm_timer_spec_t` период равен нулю. Функции пересчёта округляют вверх и возвращают ноль тиков для нулевого интервала или при переполнении."
    ],
    "example": "typedef struct\n{\n    uint32_t ticks;\n} fsm_duration_t;",
    "see": ["fsm_duration_from_ms", "fsm_duration_from_us", "fsm_time_elapsed", "add_timer"],
    "srs": "005"
  },
  {
    "id": "fsm_timer_kind_t",
    "group": "types",
    "guide": "timers",
    "summary": [
      "Selects the timer kind in `fsm_timer_spec_t`.",
      "Задаёт тип таймера в `fsm_timer_spec_t`."
    ],
    "note": [
      "`FSM_TIMER_ONCE` requires a zero period. `FSM_TIMER_PERIODICAL` requires a positive period. A zero-initialized kind is `FSM_TIMER_KIND_INVALID`. A missing kind or a mismatch with the period makes `add_timers()` reject the entire group.",
      "Для `FSM_TIMER_ONCE` период равен нулю, для `FSM_TIMER_PERIODICAL` он положителен. Нулевое значение `FSM_TIMER_KIND_INVALID` недопустимо. Если тип не задан или не соответствует периоду, `add_timers()` отклонит всю группу."
    ],
    "example": "typedef enum\n{\n    FSM_TIMER_KIND_INVALID = 0,\n    FSM_TIMER_ONCE,\n    FSM_TIMER_PERIODICAL\n} fsm_timer_kind_t;",
    "see": ["fsm_timer_spec_t", "fsm_timer_once", "fsm_timer_periodical", "add_timers"],
    "srs": "005"
  },
  {
    "id": "fsm_timer_spec_t",
    "group": "types",
    "guide": "timers",
    "summary": [
      "Describes one timer in the array passed to `add_timers()`.",
      "Описывает один таймер в массиве для `add_timers()`."
    ],
    "note": [
      "Use `fsm_timer_once()` or `fsm_timer_periodical()` to build a row inside a function. For a static array in C17, initialize the fields with constants as shown below.",
      "Внутри функции используйте `fsm_timer_once()` или `fsm_timer_periodical()`. В статическом массиве на C17 задайте поля константами, как в примере ниже."
    ],
    "example": "typedef struct\n{\n    fsm_id_t fsm;\n    fsm_timer_kind_t kind;\n    fsm_duration_t delay;\n    fsm_duration_t period;\n    fsm_events_t events;\n} fsm_timer_spec_t;",
    "fields": [
      ["`fsm`", "ID of the recipient registered with `set_fsm()`.", "ID автомата, зарегистрированного через `set_fsm()`."],
      ["`kind`", "Timer kind (`fsm_timer_kind_t`). Choose `FSM_TIMER_ONCE` or `FSM_TIMER_PERIODICAL`.", "Тип таймера (`fsm_timer_kind_t`). Укажите `FSM_TIMER_ONCE` или `FSM_TIMER_PERIODICAL`."],
      ["`delay`", "Ticks from the common start to the first deadline. Must be positive. This delay plus the ticks elapsed since the last dispatcher sample must fit in `uint32_t`.", "Число тиков от общего отсчёта до первого срока. Задержка должна быть положительной и вместе со временем от последнего отсчёта диспетчера помещаться в `uint32_t`."],
      ["`period`", "Zero for a one-shot timer. For a periodic timer, 1 to `UINT32_MAX` ticks between deadlines, independent of `delay`.", "Для разового таймера — ноль. Для периодического — от 1 до `UINT32_MAX` тиков между сроками независимо от `delay`."],
      ["`events`", "Nonempty mask of valid events to post on each expiration.", "Непустая маска допустимых событий, которую таймер ставит при каждом срабатывании."]
    ],
    "initializer": "static const fsm_timer_spec_t sensor = {\n    .fsm    = FSM_Temperature,\n    .kind   = FSM_TIMER_PERIODICAL,\n    .delay  = { .ticks = 25U },\n    .period = { .ticks = 100U },\n    .events = { .mask = UINT32_C(1) << Sample }\n};",
    "explanation": [
      "With `FSM_TICK_FREQ_HZ` set to 1000, one tick is 1 ms. The first three deadlines for `Sample` are 25, 125 and 225 ms. For a single reading at 25 ms, set `kind` to `FSM_TIMER_ONCE` and `period.ticks` to zero.",
      "При `FSM_TICK_FREQ_HZ` = 1000 Гц один тик равен 1 мс. Первые три срока для `Sample` — 25, 125 и 225 мс. Для одного измерения через 25 мс задайте `kind = FSM_TIMER_ONCE` и `period.ticks = 0`."
    ],
    "see": ["add_timers", "fsm_timer_kind_t", "fsm_timer_once", "fsm_timer_periodical", "fsm_duration_t", "fsm_events_t", "FSM_TICK_FREQ_HZ"],
    "srs": "005"
  },
  {
    "id": "fsm_timer_id_t",
    "group": "types",
    "summary": [
      "An eight-byte timer handle containing a slot index and a 48-bit generation.",
      "Дескриптор таймера размером 8 байт. Содержит индекс слота и 48-битное поколение."
    ],
    "note": [
      "Treat the handle as opaque. Single-timer calls return `FSM_TIMER_INVALID_ID` on failure. For `add_timers()`, check the return value before reading `ids`. A well-formed handle may refer to an expired timer. Discard all handles after restarting the kernel.",
      "Храните дескриптор целиком. При отказе одиночный запуск возвращает `FSM_TIMER_INVALID_ID`. После `add_timers()` проверяйте результат вызова до чтения `ids`. Корректный по форме дескриптор может относиться к уже истёкшему таймеру. После перезапуска ядра отбросьте старые дескрипторы."
    ],
    "example": "typedef struct\n{\n    uint32_t generation_low;\n    uint16_t generation_high;\n    uint16_t slot;\n} fsm_timer_id_t;",
    "see": ["add_timer", "add_timers", "fsm_timer_is_valid", "remove_timer"],
    "srs": "005"
  },
  {
    "id": "fsm_status_t",
    "group": "types",
    "summary": [
      "Status returned by state queries, event operations and profiling functions.",
      "Код результата чтения состояния, операций с событиями и запроса статистики."
    ],
    "note": [
      "`FSM_STATUS_OK` is zero. Each function lists the errors it can return.",
      "`FSM_STATUS_OK` равен нулю. Набор возможных ошибок указан в описании каждой функции."
    ],
    "example": "typedef enum\n{\n    FSM_STATUS_OK = 0,\n    FSM_STATUS_INVALID_FSM,\n    FSM_STATUS_INVALID_EVENT,\n    FSM_STATUS_NULL_ARGUMENT\n} fsm_status_t;",
    "see": ["append_event", "get_fsm_state", "fsm_profile_get_system"]
  },
  {
    "id": "fsm_timer_result_t",
    "group": "types",
    "summary": [
      "The result of cancelling one timer.",
      "Результат отмены одного таймера."
    ],
    "note": [
      "Compare the result with `FSM_TIMER_REMOVED` explicitly. Its value is zero. An invalid or stale handle yields `FSM_TIMER_NOT_FOUND`.",
      "Сравнивайте результат явно с `FSM_TIMER_REMOVED`. Это значение равно нулю. Неверный или устаревший дескриптор даёт `FSM_TIMER_NOT_FOUND`."
    ],
    "example": "typedef enum\n{\n    FSM_TIMER_REMOVED = 0,\n    FSM_TIMER_NOT_FOUND\n} fsm_timer_result_t;",
    "see": ["remove_timer", "fsm_timer_id_t"],
    "srs": "005"
  },
  {
    "id": "fsm_profile_fsm_t",
    "group": "types",
    "summary": [
      "Callback call count, total duration and longest invocation for one state machine.",
      "Число вызовов обработчика одного автомата, суммарная и максимальная длительность."
    ],
    "note": [
      "Available with `FSM_PROFILE_ENABLE=1`. The port defines the profiling clock. Its units may differ from logical timer ticks.",
      "Доступно при `FSM_PROFILE_ENABLE=1`. Единицы измерения задаёт порт. Они могут отличаться от тиков логических таймеров."
    ],
    "example": "typedef struct\n{\n    uint32_t calls;\n    uint64_t total_ticks;\n    fsm_profile_tick_t max_ticks;\n} fsm_profile_fsm_t;",
    "see": ["fsm_profile_get_fsm", "FSM_PROFILE_ENABLE"],
    "srs": "006"
  },
  {
    "id": "fsm_profile_system_t",
    "group": "types",
    "summary": [
      "Dispatcher timing, timer pool usage, expirations and event counters.",
      "Время работы диспетчера, загрузка пула таймеров, счётчики срабатываний и событий."
    ],
    "note": [
      "Available with `FSM_PROFILE_ENABLE=1`. `timer_missed_periods` counts skipped periods. `coalesced_event_posts` counts posts that overlap pending bits. A group rejected for insufficient slots increments `timer_allocation_failures` once.",
      "Доступно при `FSM_PROFILE_ENABLE=1`. Счётчик `timer_missed_periods` показывает число пропущенных периодов. Счётчик `coalesced_event_posts` учитывает постановки, в которых хотя бы один бит уже был установлен. При нехватке слотов для группы `timer_allocation_failures` увеличивается один раз за вызов."
    ],
    "example": "typedef struct\n{\n    uint64_t main_loops;\n    fsm_profile_tick_t max_loop_ticks;\n    fsm_profile_tick_t max_timer_service_ticks;\n    uint32_t active_timers;\n    uint32_t peak_active_timers;\n    uint32_t timer_expirations;\n    uint32_t timer_missed_periods;\n    uint32_t timer_allocation_failures;\n    uint32_t event_posts;\n    uint32_t coalesced_event_posts;\n} fsm_profile_system_t;",
    "see": ["fsm_profile_get_system", "FSM_PROFILE_ENABLE"],
    "srs": "006"
  },
  {
    "id": "FSM_TICK_FREQ_HZ",
    "group": "config",
    "summary": [
      "Logical clock frequency in hertz. The default 100,000 Hz gives 10 µs per tick.",
      "Частота логических часов в герцах. По умолчанию 100 000 Гц, один тик равен 10 мкс."
    ],
    "note": [
      "Use an integer from 1 to `UINT32_MAX` that the port supports. Configure the hardware clock separately.",
      "Укажите целое число от 1 до `UINT32_MAX` с учётом ограничений порта. Частоту аппаратного источника времени задают отдельно."
    ],
    "example": "#define FSM_TICK_FREQ_HZ UINT32_C(100000)",
    "see": ["fsm_duration_from_us", "fsm_time_elapsed"],
    "srs": "006"
  },
  {
    "id": "FSM_TIMER_COUNT",
    "group": "config",
    "summary": [
      "Number of timer slots shared by all state machines. The default is 10.",
      "Размер общего для всех автоматов пула таймеров. По умолчанию 10 слотов."
    ],
    "note": [
      "Choose 1 to 256 slots. Allow for the maximum number of timers that can be active together. Check the peak in a profiling build.",
      "Допустимо от 1 до 256 слотов. Учитывайте максимальное число одновременно активных таймеров. Пиковую загрузку можно проверить с помощью профилирования."
    ],
    "example": "#define FSM_TIMER_COUNT UINT32_C(10)",
    "see": ["add_timer", "add_timers", "fsm_profile_get_system"],
    "srs": "006"
  },
  {
    "id": "FSM_PROFILE_ENABLE",
    "group": "config",
    "summary": [
      "Set to `1` to record timing and resource statistics. The default is `0`.",
      "Значение `1` включает сбор статистики времени и ресурсов. По умолчанию `0`."
    ],
    "note": [
      "Profiling uses additional memory and execution time. Check the port’s profiling clock before converting readings to microseconds.",
      "Профилирование требует дополнительной памяти и времени. Для перевода измерений в микросекунды уточните частоту счётчика профилирования в порте."
    ],
    "example": "#define FSM_PROFILE_ENABLE 0",
    "see": ["fsm_profile_get_system", "fsm_profile_get_fsm"],
    "srs": "006"
  },
  {
    "id": "FSM_TEST_ENABLE",
    "group": "config",
    "summary": [
      "Set to `1` to enable one-pass execution in tests. The default is `0`.",
      "Значение `1` включает пошаговый запуск диспетчера в тестах. По умолчанию `0`."
    ],
    "note": [
      "In test mode `main_fsm()` returns after one pass and `fsm_test_run_once()` is available. Keep this option at zero in all firmware builds.",
      "В тестовом режиме `main_fsm()` возвращает управление после одного прохода и доступна функция `fsm_test_run_once()`. Для любой сборки прошивки оставляйте значение 0."
    ],
    "example": "#define FSM_TEST_ENABLE 0",
    "see": ["fsm_test_run_once", "main_fsm"],
    "srs": "006"
  },
  {
    "id": "fsm_ring_init",
    "group": "ring",
    "signature": "bool fsm_ring_init(fsm_ring_t *buffer, unsigned char *storage, size_t capacity);",
    "summary": [
      "Initialize an empty byte ring buffer over caller-provided storage.",
      "Создаёт пустой кольцевой буфер в памяти приложения."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Descriptor to initialize.", "Дескриптор для инициализации."],
      "storage": ["Writable array reserved for this buffer, separate from the descriptor.", "Доступный для записи массив, выделенный только этому буферу и не пересекающийся с дескриптором."],
      "capacity": ["Storage capacity in bytes, greater than zero.", "Ёмкость в байтах, больше нуля."]
    },
    "returns": [
      ["`true`", "The buffer is empty and ready for use.", "Буфер пуст и готов к работе."],
      ["`false`", "A pointer is `NULL` or capacity is zero. The descriptor is unchanged.", "Один из указателей равен `NULL` или ёмкость равна нулю. Дескриптор не изменён."]
    ],
    "note": [
      "All `capacity` bytes are usable. Keep the array alive for as long as the buffer is in use.",
      "Доступны все `capacity` байтов. Массив должен существовать всё время работы с буфером."
    ],
    "example": "static unsigned char storage[64];\nstatic fsm_ring_t ring;\n\nif (!fsm_ring_init(&ring, storage, sizeof storage)) {\n    return;\n}",
    "see": ["fsm_ring_put_byte", "fsm_ring_write", "fsm_ring_read"]
  },
  {
    "id": "fsm_ring_put_byte",
    "group": "ring",
    "signature": "bool fsm_ring_put_byte(fsm_ring_t *buffer, unsigned char byte);",
    "summary": [
      "Append one byte if there is space.",
      "Добавляет один байт, если есть место."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."],
      "byte": ["Byte to append.", "Добавляемый байт."]
    },
    "returns": [
      ["`true`", "One byte was appended.", "Байт записан."],
      ["`false`", "The buffer is full. Its contents are unchanged.", "Буфер полон. Содержимое не изменилось."]
    ],
    "note": [
      "A full buffer preserves the oldest byte. Check the result to detect a dropped byte.",
      "При заполнении буфера старые данные сохраняются. Проверяйте результат, чтобы обнаружить пропуск байта."
    ],
    "example": "if (!fsm_ring_put_byte(&ring, 0x0AU)) {\n    return;\n}",
    "see": ["fsm_ring_write", "fsm_ring_avail"]
  },
  {
    "id": "fsm_ring_write",
    "group": "ring",
    "signature": "size_t fsm_ring_write(fsm_ring_t *buffer, const unsigned char *source, size_t count);",
    "summary": [
      "Append as many bytes as fit, starting at the beginning of the block.",
      "Записывает столько байтов с начала блока, сколько помещается в буфер."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(count)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."],
      "source": ["At least `count` readable bytes outside the buffer and its storage. May be `NULL` for zero bytes.", "Не менее `count` доступных для чтения байтов вне буфера и его хранилища. При `count == 0` допустим `NULL`."],
      "count": ["Number of bytes offered for writing.", "Размер исходного блока в байтах."]
    },
    "returns": [
      ["`size_t`", "Number of bytes copied, possibly zero or less than `count`.", "Число записанных байтов. Может быть меньше `count` или равно нулю."]
    ],
    "note": [
      "For a partial write, retry the suffix starting at `source + written`. Use `fsm_ring_try_write()` if splitting the block is unacceptable.",
      "При частичной записи остаток начинается с `source + written`. Если блок нельзя делить, используйте `fsm_ring_try_write()`."
    ],
    "example": "const unsigned char data[] = { 1U, 2U, 3U };\nsize_t written = fsm_ring_write(&ring, data, sizeof data);\nif (written < sizeof data) {\n    /* Keep the remaining bytes for a later call. */\n    return;\n}",
    "see": ["fsm_ring_try_write", "fsm_ring_put_byte", "fsm_ring_read"]
  },
  {
    "id": "fsm_ring_try_write",
    "group": "ring",
    "signature": "bool fsm_ring_try_write(fsm_ring_t *buffer, const unsigned char *source, size_t count);",
    "summary": [
      "Append a block only if it fits in full.",
      "Записывает блок, только если он помещается целиком."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(count)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."],
      "source": ["At least `count` readable bytes outside the buffer and its storage. May be `NULL` for zero bytes.", "Не менее `count` доступных для чтения байтов вне буфера и его хранилища. При `count == 0` допустим `NULL`."],
      "count": ["Exact block size in bytes.", "Точный размер блока в байтах."]
    },
    "returns": [
      ["`true`", "The entire block was accepted. A zero-length write also succeeds.", "Блок принят целиком. Запись нулевой длины также успешна."],
      ["`false`", "Insufficient space. The buffer is unchanged.", "Недостаточно места. Буфер не изменён."]
    ],
    "note": [
      "The block may wrap around the end of the array. The space check takes constant time.",
      "Блок может пересекать конец массива. Проверка свободного места занимает постоянное время."
    ],
    "example": "const unsigned char frame[] = { 0xA5U, 0x01U, 0x5AU };\nif (!fsm_ring_try_write(&ring, frame, sizeof frame)) {\n    return;\n}",
    "see": ["fsm_ring_write", "fsm_ring_avail", "fsm_ring_read"]
  },
  {
    "id": "fsm_ring_read",
    "group": "ring",
    "signature": "size_t fsm_ring_read(fsm_ring_t *buffer, unsigned char *destination, size_t count);",
    "summary": [
      "Copy and remove the oldest available bytes.",
      "Копирует и удаляет из буфера самые старые байты."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(count)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."],
      "destination": ["Space for `count` bytes outside the buffer and its storage. May be `NULL` for zero bytes.", "Область на `count` байтов вне буфера и его хранилища. При `count == 0` допустим `NULL`."],
      "count": ["Maximum number of bytes to read.", "Максимальное число байтов для чтения."]
    },
    "returns": [
      ["`size_t`", "Number of bytes copied, up to `count`. Returns zero if the buffer is empty or `count` is zero.", "Число прочитанных байтов, не больше `count`. Если буфер пуст или `count` равен нулю, возвращает ноль."]
    ],
    "note": [
      "Only the first `n` destination bytes change when the call returns `n`. The remaining bytes keep their previous values.",
      "Если функция вернула `n`, она записала только первые `n` байтов в `destination`. Остальные байты сохранили прежние значения."
    ],
    "example": "unsigned char data[16];\nsize_t n = fsm_ring_read(&ring, data, sizeof data);\nif (n == 0U) {\n    return;\n}",
    "see": ["fsm_ring_read_back", "fsm_ring_used", "fsm_ring_write"]
  },
  {
    "id": "fsm_ring_read_back",
    "group": "ring",
    "signature": "size_t fsm_ring_read_back(fsm_ring_t *buffer, unsigned char *destination, size_t count);",
    "summary": [
      "Copy and remove the newest bytes in their original order.",
      "Извлекает последние записанные байты, сохраняя их порядок."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(count)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."],
      "destination": ["Space for `count` bytes outside the buffer and its storage. May be `NULL` for zero bytes.", "Область на `count` байтов вне буфера и его хранилища. При `count == 0` допустим `NULL`."],
      "count": ["Maximum number of bytes to read.", "Максимальное число байтов для чтения."]
    },
    "returns": [
      ["`size_t`", "Number of bytes removed, up to `count`. An empty buffer yields zero.", "Число извлечённых байтов, не больше `count`. Для пустого буфера возвращает ноль."]
    ],
    "note": [
      "Reading two bytes from the back of `A B C D` returns `C D` and leaves `A B` in the buffer.",
      "Чтение двух байтов с конца буфера `A B C D` вернёт `C D`. В буфере останутся `A B`."
    ],
    "example": "unsigned char tail[2];\nsize_t n = fsm_ring_read_back(&ring, tail, sizeof tail);\nif (n < sizeof tail) {\n    return;\n}",
    "see": ["fsm_ring_read", "fsm_ring_used"]
  },
  {
    "id": "fsm_ring_used",
    "group": "ring",
    "signature": "size_t fsm_ring_used(const fsm_ring_t *buffer);",
    "summary": [
      "Report the number of bytes currently stored.",
      "Возвращает число байтов в буфере."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."]
    },
    "returns": [
      ["`size_t`", "Occupied bytes, from zero to the buffer capacity.", "Число занятых байтов от нуля до полной ёмкости."]
    ],
    "note": [
      "This query leaves the next byte available to `fsm_ring_read()`.",
      "Следующий байт остаётся в буфере до вызова `fsm_ring_read()` или другой операции извлечения."
    ],
    "example": "unsigned char header[4];\nif (fsm_ring_used(&ring) >= sizeof header) {\n    (void)fsm_ring_read(&ring, header, sizeof header);\n}",
    "see": ["fsm_ring_avail", "fsm_ring_read"]
  },
  {
    "id": "fsm_ring_avail",
    "group": "ring",
    "signature": "size_t fsm_ring_avail(const fsm_ring_t *buffer);",
    "summary": [
      "Report the number of bytes that can still be written.",
      "Возвращает число свободных байтов в буфере."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."]
    },
    "returns": [
      ["`size_t`", "Capacity minus the number of stored bytes. A full buffer yields zero.", "Ёмкость за вычетом занятых байтов. Если буфер полон, возвращает ноль."]
    ],
    "note": [
      "The query reserves no space. To check and append a complete block in one call, use `fsm_ring_try_write()`.",
      "Проверка не резервирует место. Чтобы проверить и записать блок целиком за один вызов, используйте `fsm_ring_try_write()`."
    ],
    "example": "if (fsm_ring_avail(&ring) == 0U) {\n    return;\n}",
    "see": ["fsm_ring_used", "fsm_ring_try_write"]
  },
  {
    "id": "fsm_ring_clear",
    "group": "ring",
    "signature": "void fsm_ring_clear(fsm_ring_t *buffer);",
    "summary": [
      "Discard all bytes and keep the buffer ready for reuse.",
      "Удаляет все данные из буфера и оставляет его готовым к записи."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The buffer never masks interrupts. Prevent concurrent access to the same instance, including from IRQ handlers.",
      "Буфер не маскирует прерывания. Исключите одновременный доступ к одному буферу, в том числе из IRQ."
    ],
    "params": {
      "buffer": ["Initialized ring buffer.", "Инициализированный кольцевой буфер."]
    },
    "returns": [],
    "note": [
      "Only the read position and byte count are reset. The underlying bytes remain in memory.",
      "Сбрасываются только позиция чтения и счётчик занятых байтов. Содержимое массива остаётся в памяти."
    ],
    "example": "fsm_ring_clear(&ring);",
    "see": ["fsm_ring_used", "fsm_ring_avail", "fsm_ring_init"]
  },
  {
    "id": "fsm_ring_t",
    "group": "ring",
    "summary": [
      "Descriptor of a byte ring buffer backed by application storage.",
      "Дескриптор кольцевого буфера в памяти приложения."
    ],
    "note": [
      "Initialize the descriptor before use. Keep the backing array alive and serialize all access to this instance.",
      "Перед использованием инициализируйте буфер. Сохраняйте массив на всё время работы и исключите одновременный доступ к одному экземпляру."
    ],
    "example": "typedef struct\n{\n    unsigned char *storage;\n    size_t capacity;\n    size_t read_pos;\n    size_t used;\n} fsm_ring_t;",
    "see": ["fsm_ring_init", "fsm_ring_try_write", "fsm_ring_read"]
  },
  {
    "id": "fsm_queue_init",
    "group": "queue",
    "signature": "static inline bool fsm_queue_init(fsm_queue_t *queue, void *storage, size_t capacity, size_t item_size);",
    "summary": [
      "Initialize an empty queue of fixed-size records.",
      "Создаёт пустую очередь записей фиксированного размера."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Descriptor to initialize.", "Дескриптор для инициализации."],
      "storage": ["At least `capacity * item_size` writable bytes reserved for the queue, separate from its descriptor.", "Не менее `capacity * item_size` байтов для записи. Память выделена только очереди и не пересекается с дескриптором."],
      "capacity": ["Number of records, greater than zero.", "Число записей, больше нуля."],
      "item_size": ["Size of one record in bytes, greater than zero.", "Размер одной записи в байтах, больше нуля."]
    },
    "returns": [
      ["`true`", "The queue is empty and ready for use.", "Очередь пуста и готова к работе."],
      ["`false`", "A pointer is `NULL`, a size is zero, or the product overflows `size_t`. The descriptor is unchanged.", "Нулевой указатель, нулевая ёмкость или размер записи, либо произведение не помещается в `size_t`. Дескриптор не изменён."]
    ],
    "note": [
      "Keep the storage valid for the queue's lifetime. In C++, use trivially copyable record types.",
      "Хранилище должно существовать всё время работы с очередью. В C++ используйте тривиально копируемые типы записей."
    ],
    "example": "static uint32_t storage[8];\nstatic fsm_queue_t queue;\nconst size_t capacity = sizeof storage / sizeof storage[0];\n\nif (!fsm_queue_init(&queue, storage, capacity, sizeof storage[0])) {\n    return;\n}",
    "see": ["fsm_queue_try_push", "fsm_queue_try_pop", "fsm_queue_try_pop_back"]
  },
  {
    "id": "fsm_queue_try_push",
    "group": "queue",
    "signature": "static inline bool fsm_queue_try_push(fsm_queue_t *queue, const void *item);",
    "summary": [
      "Append one complete record to the queue.",
      "Добавляет в конец очереди одну запись целиком."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(item_size)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Initialized queue.", "Инициализированная очередь."],
      "item": ["Readable record of `item_size` bytes outside the queue descriptor and its storage.", "Доступная для чтения запись размером `item_size` байтов вне дескриптора очереди и её хранилища."]
    },
    "returns": [
      ["`true`", "The record was copied.", "Запись скопирована в очередь."],
      ["`false`", "The queue is full and remains unchanged.", "Очередь заполнена. Её содержимое не изменилось."]
    ],
    "note": [
      "The queue stores a copy of the record. You can reuse the source after the call.",
      "Очередь хранит копию записи. После вызова исходную переменную можно использовать снова."
    ],
    "example": "uint32_t sample = 1234U;\nif (!fsm_queue_try_push(&queue, &sample)) {\n    return;\n}",
    "see": ["fsm_queue_try_pop", "fsm_queue_try_pop_back", "fsm_queue_avail"]
  },
  {
    "id": "fsm_queue_try_pop",
    "group": "queue",
    "signature": "static inline bool fsm_queue_try_pop(fsm_queue_t *queue, void *item);",
    "summary": [
      "Remove the oldest record and copy it to the caller.",
      "Извлекает самую старую запись из очереди."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(item_size)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Initialized queue.", "Инициализированная очередь."],
      "item": ["Writable destination of `item_size` bytes outside the queue descriptor and its storage.", "Область для записи `item_size` байтов вне дескриптора очереди и её хранилища."]
    },
    "returns": [
      ["`true`", "One complete record was copied to `item`.", "В `item` скопирована одна полная запись."],
      ["`false`", "The queue is empty. The destination is unchanged.", "Очередь пуста. Область назначения не изменена."]
    ],
    "note": [
      "Use this operation for FIFO order.",
      "Используйте для чтения в порядке поступления (FIFO)."
    ],
    "example": "uint32_t sample;\nif (!fsm_queue_try_pop(&queue, &sample)) {\n    return;\n}",
    "see": ["fsm_queue_try_push", "fsm_queue_try_pop_back", "fsm_queue_used"]
  },
  {
    "id": "fsm_queue_try_pop_back",
    "group": "queue",
    "signature": "static inline bool fsm_queue_try_pop_back(fsm_queue_t *queue, void *item);",
    "summary": [
      "Remove the newest record and copy it to the caller.",
      "Извлекает последнюю добавленную запись из очереди."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(item_size)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Initialized queue.", "Инициализированная очередь."],
      "item": ["Writable destination of `item_size` bytes outside the queue descriptor and its storage.", "Область для записи `item_size` байтов вне дескриптора очереди и её хранилища."]
    },
    "returns": [
      ["`true`", "One complete record was copied to `item`.", "В `item` скопирована одна полная запись."],
      ["`false`", "The queue is empty. The destination is unchanged.", "Очередь пуста. Область назначения не изменена."]
    ],
    "note": [
      "Repeated calls read records in reverse arrival order (LIFO).",
      "При повторных вызовах записи извлекаются в порядке, обратном поступлению (LIFO)."
    ],
    "example": "uint32_t latest;\nif (!fsm_queue_try_pop_back(&queue, &latest)) {\n    return;\n}",
    "see": ["fsm_queue_try_push", "fsm_queue_try_pop", "fsm_queue_used"]
  },
  {
    "id": "fsm_queue_used",
    "group": "queue",
    "signature": "static inline size_t fsm_queue_used(const fsm_queue_t *queue);",
    "summary": [
      "Report the number of records in the queue.",
      "Возвращает число записей в очереди."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Initialized queue.", "Инициализированная очередь."]
    },
    "returns": [
      ["`size_t`", "Number of complete records currently stored.", "Число полных записей в очереди."]
    ],
    "note": [
      "The result counts records of the size given to `fsm_queue_init()`. Reading the count leaves the queue unchanged.",
      "За единицу принят размер записи, заданный при вызове `fsm_queue_init()`. Проверка не изменяет очередь."
    ],
    "example": "if (fsm_queue_used(&queue) < 4U) {\n    return;\n}",
    "see": ["fsm_queue_avail", "fsm_queue_try_pop"]
  },
  {
    "id": "fsm_queue_avail",
    "group": "queue",
    "signature": "static inline size_t fsm_queue_avail(const fsm_queue_t *queue);",
    "summary": [
      "Report how many more records fit in the queue.",
      "Возвращает число свободных мест в очереди."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Initialized queue.", "Инициализированная очередь."]
    },
    "returns": [
      ["`size_t`", "Record capacity minus the number of stored records.", "Ёмкость в записях за вычетом числа занятых мест."]
    ],
    "note": [
      "The query reserves no slots. Check the result of each `fsm_queue_try_push()` call.",
      "Проверка не резервирует места. Проверяйте результат каждого вызова `fsm_queue_try_push()`."
    ],
    "example": "if (fsm_queue_avail(&queue) < 2U) {\n    return;\n}",
    "see": ["fsm_queue_used", "fsm_queue_try_push"]
  },
  {
    "id": "fsm_queue_clear",
    "group": "queue",
    "signature": "static inline void fsm_queue_clear(fsm_queue_t *queue);",
    "summary": [
      "Discard all records while keeping the queue configuration.",
      "Удаляет все записи и сохраняет настройки очереди."
    ],
    "context": ["Serialized access", "Последовательный доступ"],
    "cost": "O(1)",
    "irq": [
      "The queue never masks interrupts. Serialize all access to this queue, including access from IRQ handlers.",
      "Очередь не маскирует прерывания. Исключите одновременный доступ к одной очереди, в том числе из IRQ."
    ],
    "params": {
      "queue": ["Initialized queue.", "Инициализированная очередь."]
    },
    "returns": [],
    "note": [
      "The backing storage retains its previous bytes. Capacity and record size stay the same.",
      "Содержимое хранилища остаётся в памяти. Ёмкость очереди и размер записи сохраняются."
    ],
    "example": "fsm_queue_clear(&queue);",
    "see": ["fsm_queue_used", "fsm_queue_avail", "fsm_queue_init"]
  },
  {
    "id": "fsm_queue_t",
    "group": "queue",
    "summary": [
      "Descriptor of a queue of fixed-size records.",
      "Дескриптор очереди записей фиксированного размера."
    ],
    "note": [
      "Use queue operations to preserve record boundaries. Keep the array alive and serialize access to this instance.",
      "Используйте функции очереди для сохранения границ записей. Сохраняйте массив на всё время работы и исключите одновременный доступ к одной очереди."
    ],
    "example": "typedef struct\n{\n    fsm_ring_t buffer;\n    size_t item_size;\n} fsm_queue_t;",
    "see": ["fsm_queue_init", "fsm_queue_try_push", "fsm_queue_try_pop"]
  },
  {
    "id": "divmod_u64_u16",
    "group": "division",
    "signature": "udiv_result_t divmod_u64_u16(uint64_t dividend, uint16_t divisor);",
    "summary": [
      "Divide an unsigned 64-bit value by an unsigned 16-bit value and return the quotient and remainder.",
      "Делит беззнаковое 64-битное число на беззнаковое 16-битное и возвращает частное и остаток."
    ],
    "context": ["Main or IRQ", "Основной контекст и IRQ"],
    "cost": "O(1)",
    "irq": [
      "No shared state or interrupt masking. Main code and IRQ handlers can call the function concurrently.",
      "Общего состояния нет, прерывания не маскируются. Одновременные вызовы из основного кода и IRQ допустимы."
    ],
    "params": {
      "dividend": ["Any `uint64_t` value.", "Любое значение типа `uint64_t`."],
      "divisor": ["Check the range `1..UINT16_MAX` before converting the divisor.", "До преобразования типа проверьте, что делитель входит в диапазон `1..UINT16_MAX`."]
    },
    "returns": [
      ["`quotient`", "Integer quotient rounded down (`uint64_t`).", "Частное с округлением вниз (`uint64_t`)."],
      ["`remainder`", "Remainder smaller than `divisor` (`uint32_t`).", "Остаток меньше `divisor` (`uint32_t`)."]
    ],
    "note": [
      "Division by zero violates the contract. To divide by a larger value, use `divmod_u64_u32()`.",
      "Деление на ноль нарушает контракт. Для делителя больше `UINT16_MAX` используйте `divmod_u64_u32()`."
    ],
    "example": "const uint64_t ms = 2507U;\nudiv_result_t t = divmod_u64_u16(ms, 1000U);\n/* t.quotient = 2 s, t.remainder = 507 ms */",
    "see": ["divmod_u64_u32", "udiv_result_t"],
    "srs": "006"
  },
  {
    "id": "divmod_u64_u32",
    "group": "division",
    "signature": "udiv_result_t divmod_u64_u32(uint64_t dividend, uint32_t divisor);",
    "summary": [
      "Divide an unsigned 64-bit value by an unsigned 32-bit value and return the quotient and remainder.",
      "Делит беззнаковое 64-битное число на беззнаковое 32-битное и возвращает частное и остаток."
    ],
    "context": ["Main or IRQ", "Основной контекст и IRQ"],
    "cost": "O(1)",
    "irq": [
      "No shared state or interrupt masking. Main code and IRQ handlers can call the function concurrently.",
      "Общего состояния нет, прерывания не маскируются. Одновременные вызовы из основного кода и IRQ допустимы."
    ],
    "params": {
      "dividend": ["Any `uint64_t` value.", "Любое значение типа `uint64_t`."],
      "divisor": ["Check the range `1..UINT32_MAX` before converting the divisor.", "До преобразования типа проверьте, что делитель входит в диапазон `1..UINT32_MAX`."]
    },
    "returns": [
      ["`quotient`", "Integer quotient rounded down (`uint64_t`).", "Частное с округлением вниз (`uint64_t`)."],
      ["`remainder`", "Remainder smaller than `divisor` (`uint32_t`).", "Остаток меньше `divisor` (`uint32_t`)."]
    ],
    "note": [
      "Division by zero violates the contract. When converting a hardware timestamp, first obtain a consistent sample from the port.",
      "Деление на ноль нарушает контракт. Для пересчёта показаний аппаратного счётчика сначала получите согласованный отсчёт времени от порта."
    ],
    "example": "const uint64_t us = 2500123U;\nudiv_result_t t = divmod_u64_u32(us, 1000000U);\n/* t.quotient = 2 s, t.remainder = 500123 us */",
    "see": ["divmod_u64_u16", "udiv_result_t"],
    "srs": "006"
  },
  {
    "id": "udiv_result_t",
    "group": "division",
    "summary": [
      "The quotient and remainder of unsigned integer division.",
      "Частное и остаток от деления беззнаковых целых чисел."
    ],
    "note": [
      "For a positive divisor, `dividend = quotient × divisor + remainder` and `remainder < divisor`.",
      "Для положительного делителя выполняются условия `dividend = quotient × divisor + remainder` и `remainder < divisor`."
    ],
    "example": "typedef struct\n{\n    uint64_t quotient;\n    uint32_t remainder;\n} udiv_result_t;",
    "see": ["divmod_u64_u16", "divmod_u64_u32"],
    "srs": "006"
  }
];
