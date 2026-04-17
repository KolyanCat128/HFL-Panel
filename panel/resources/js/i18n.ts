const translations = {
    en: {
        nav: {
            dashboard: 'Dashboard',
            vms: 'Virtual Machines',
            gameServers: 'Game Servers',
            firewall: 'Firewall',
            monitoring: 'Monitoring',
            billing: 'Billing',
            network: 'Network',
            users: 'Users',
            settings: 'Settings',
            plugins: 'Plugins',
            builder: 'Visual Builder',
        },
        common: {
            create: 'Create',
            delete: 'Delete',
            edit: 'Edit',
            save: 'Save',
            cancel: 'Cancel',
            search: 'Search...',
            loading: 'Loading...',
            noData: 'No data',
            confirm: 'Are you sure?',
            start: 'Start',
            stop: 'Stop',
            restart: 'Restart',
            status: 'Status',
            name: 'Name',
            actions: 'Actions',
            id: 'ID',
        },
        status: {
            running: 'Running',
            stopped: 'Stopped',
            creating: 'Creating',
            error: 'Error',
            online: 'Online',
            offline: 'Offline',
            paused: 'Paused',
            migrating: 'Migrating',
        },
        dashboard: {
            title: 'Dashboard',
            totalVMs: 'Total VMs',
            runningVMs: 'Running VMs',
            totalServers: 'Game Servers',
            activeAlerts: 'Active Alerts',
            cpuUsage: 'CPU Usage',
            memoryUsage: 'Memory',
            diskUsage: 'Disk',
            networkTraffic: 'Network',
        },
        vm: {
            title: 'Virtual Machines',
            createNew: 'Create VM',
            cpus: 'vCPUs',
            memory: 'Memory',
            disk: 'Disk',
            os: 'OS',
            node: 'Node',
            ip: 'IP Address',
            console: 'Console',
            snapshot: 'Snapshot',
            migrate: 'Migrate',
        },
        gameServer: {
            title: 'Game Servers',
            createNew: 'Create Server',
            game: 'Game',
            slots: 'Slots',
            players: 'Players',
            map: 'Map',
            rcon: 'RCON',
            console: 'Console',
        },
    },
    ru: {
        nav: {
            dashboard: 'Панель управления',
            vms: 'Виртуальные машины',
            gameServers: 'Игровые серверы',
            firewall: 'Файрвол',
            monitoring: 'Мониторинг',
            billing: 'Биллинг',
            network: 'Сеть',
            users: 'Пользователи',
            settings: 'Настройки',
            plugins: 'Плагины',
            builder: 'Визуальный конструктор',
        },
        common: {
            create: 'Создать',
            delete: 'Удалить',
            edit: 'Редактировать',
            save: 'Сохранить',
            cancel: 'Отмена',
            search: 'Поиск...',
            loading: 'Загрузка...',
            noData: 'Нет данных',
            confirm: 'Вы уверены?',
            start: 'Запустить',
            stop: 'Остановить',
            restart: 'Перезапустить',
            status: 'Статус',
            name: 'Имя',
            actions: 'Действия',
            id: 'ID',
        },
        status: {
            running: 'Работает',
            stopped: 'Остановлена',
            creating: 'Создание',
            error: 'Ошибка',
            online: 'Онлайн',
            offline: 'Офлайн',
            paused: 'Пауза',
            migrating: 'Миграция',
        },
        dashboard: {
            title: 'Панель управления',
            totalVMs: 'Всего ВМ',
            runningVMs: 'Запущенных ВМ',
            totalServers: 'Игровых серверов',
            activeAlerts: 'Активных алертов',
            cpuUsage: 'Загрузка CPU',
            memoryUsage: 'Память',
            diskUsage: 'Диск',
            networkTraffic: 'Сеть',
        },
        vm: {
            title: 'Виртуальные машины',
            createNew: 'Создать ВМ',
            cpus: 'vCPU',
            memory: 'Память',
            disk: 'Диск',
            os: 'ОС',
            node: 'Нода',
            ip: 'IP адрес',
            console: 'Консоль',
            snapshot: 'Снапшот',
            migrate: 'Миграция',
        },
        gameServer: {
            title: 'Игровые серверы',
            createNew: 'Создать сервер',
            game: 'Игра',
            slots: 'Слоты',
            players: 'Игроки',
            map: 'Карта',
            rcon: 'RCON',
            console: 'Консоль',
        },
    },
};

type Lang = keyof typeof translations;

let currentLang: Lang = 'en';

export function setLanguage(lang: Lang) {
    currentLang = lang;
}

export function t(key: string): string {
    const keys = key.split('.');
    let result: any = translations[currentLang];
    for (const k of keys) {
        result = result?.[k];
    }
    return result ?? key;
}

export default translations;
