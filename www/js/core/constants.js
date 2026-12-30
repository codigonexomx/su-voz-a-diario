export const INTRO_VIDEO_CONFIG = {
    startDate: '2026-04-07',
    endDate: '2026-04-11',
    url: 'https://www.youtube.com/embed/LfGZnrbmWaM',
    label: '🎬 Video introductorio',
    title: 'Introducción a Deuteronomio',
    note: 'Antes de comenzar la lectura, puedes ver esta introducción.'
};

export const INTRO_VIDEO_CONFIG_MICAH = {
    startDate: '2026-06-21',
    endDate: '2026-06-25',
    url: 'https://www.youtube.com/embed/114lAJ5fPL0',
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Miqueas',
    note: 'Antes de comenzar la lectura de Miqueas, te recomendamos ver esta breve introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_2TIMOTHY = {
    startDate: '2026-06-13',
    endDate: '2026-06-20',
    url: 'https://www.youtube.com/embed/fNIwuJKVu88',
    label: '🎬 Video introductorio',
    title: 'Introducción a 2 Timoteo',
    note: 'Antes de continuar la lectura de este libro, mira esta breve introducción para comprender mejor su contexto, propósito y mensaje principal.'
};

export const INTRO_VIDEO_CONFIG_PSALMS = {
    startDate: '2026-07-01',
    endDate: '2026-07-10',
    url: 'https://www.youtube.com/embed/iW__xJmVyJ0',
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Salmos',
    note: 'Antes de comenzar la lectura de Salmos, te recomendamos ver esta breve introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_1SAMUEL = {
    startDate: '2026-09-01',
    endDate: '2026-09-05',
    url: 'https://www.youtube.com/embed/R0fBgSsTfUE',
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de 1 Samuel',
    note: 'Antes de comenzar la lectura de 1 Samuel, te recomendamos ver esta breve introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_2PETER = {
    startDate: '2026-10-24',
    endDate: '2026-10-27',
    url: 'https://www.youtube.com/embed/c3FzB5MiJ38',
    inlinePlayer: true,
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de 2 Pedro',
    note: 'Antes de comenzar la lectura de 2 Pedro, te recomendamos ver esta breve introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_HOSEA = {
    startDate: '2026-11-01',
    endDate: '2026-11-04',
    url: 'https://www.youtube.com/embed/wyEJ9jynm0M',
    inlinePlayer: true,
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Oseas',
    note: 'Antes de comenzar la lectura de Oseas, te recomendamos ver esta introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_REVELATION = {
    startDate: '2026-11-18',
    endDate: '2026-11-22',
    url: 'https://www.youtube.com/embed/DOIFL7tllR4',
    inlinePlayer: true,
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Apocalipsis',
    note: 'Antes de comenzar la lectura de Apocalipsis, te recomendamos ver esta introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_HAGGAI = {
    startDate: '2026-12-24',
    endDate: '2026-12-26',
    url: 'https://www.youtube.com/embed/RzcfNEg_N9U',
    inlinePlayer: true,
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Hageo',
    note: 'Antes de comenzar la lectura de Hageo, te recomendamos ver esta introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_MALACHI = {
    startDate: '2026-12-27',
    endDate: '2026-12-31',
    url: 'https://www.youtube.com/embed/ok2GX3XNZr8',
    inlinePlayer: true,
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Malaquías',
    note: 'Antes de comenzar la lectura de Malaquías, te recomendamos ver esta introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIG_ESTHER = {
    startDate: '2027-01-01',
    endDate: '2027-01-06',
    url: 'https://www.youtube.com/embed/HHI7lRIvcBY',
    inlinePlayer: true,
    label: '🎬 Video introductorio',
    title: 'Introducción al libro de Ester',
    note: 'Antes de comenzar la lectura de Ester, te recomendamos ver esta introducción para comprender mejor su contexto, mensaje y propósito.'
};

export const INTRO_VIDEO_CONFIGS = [
    INTRO_VIDEO_CONFIG,
    INTRO_VIDEO_CONFIG_2TIMOTHY,
    INTRO_VIDEO_CONFIG_MICAH,
    INTRO_VIDEO_CONFIG_PSALMS,
    INTRO_VIDEO_CONFIG_1SAMUEL,
    INTRO_VIDEO_CONFIG_2PETER,
    INTRO_VIDEO_CONFIG_HOSEA,
    INTRO_VIDEO_CONFIG_REVELATION,
    INTRO_VIDEO_CONFIG_HAGGAI,
    INTRO_VIDEO_CONFIG_MALACHI,
    INTRO_VIDEO_CONFIG_ESTHER
];

export function getIntroVideoConfig(dateStr) {
    return INTRO_VIDEO_CONFIGS.find(config => dateStr >= config.startDate && dateStr <= config.endDate) || null;
}

export function shouldShowIntroVideo(dateStr) {
    return INTRO_VIDEO_CONFIGS.some(config => dateStr >= config.startDate && dateStr <= config.endDate);
}

export const BADGE_LEVELS = [
    { min: 365, key: 'corona', label: 'Corona', icon: '👑' },
    { min: 180, key: 'diamante', label: 'Diamante', icon: '💎' },
    { min: 100, key: 'oro', label: 'Oro', icon: '🥇' },
    { min: 60, key: 'plata', label: 'Plata', icon: '🥈' },
    { min: 30, key: 'bronce', label: 'Bronce', icon: '🥉' },
    { min: 15, key: 'cobre', label: 'Cobre', icon: '🟤' }
];

export function getBadgeForStreak(streakValue, badgeLevels = BADGE_LEVELS) {
    for (const level of badgeLevels) {
        if (streakValue >= level.min) {
            return level;
        }
    }

    return {
        key: 'inicial',
        label: 'Inicio',
        icon: '⭐'
    };
}
