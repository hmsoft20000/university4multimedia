import { useState } from 'react';
import { AppBar, Toolbar, IconButton, Typography, Breadcrumbs, Menu, MenuItem, ListItemText } from '@mui/material';
import { Home, Language, DarkMode, LightMode, Check } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useThemeStore } from '@/stores/themeStore';
import { getConfig } from '@/lib/config';

export const Navbar = () => {
    const { t, i18n } = useTranslation();
    const { mode, toggleTheme } = useThemeStore();
    const config = getConfig();

    const [langAnchorEl, setLangAnchorEl] = useState<null | HTMLElement>(null);
    const openLangMenu = Boolean(langAnchorEl);

    const handleLangClick = (event: React.MouseEvent<HTMLElement>) => {
        setLangAnchorEl(event.currentTarget);
    };

    const handleLangClose = () => {
        setLangAnchorEl(null);
    };

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
        handleLangClose();
    };

    const languageNames: Record<string, string> = {
        ar: 'العربية',
        en: 'English',
        de: 'Deutsch'
    };

    return (
        <AppBar
            position="sticky"
            color="transparent"
            elevation={0}
            className="bg-transparent backdrop-blur-sm pt-2"
            sx={{ zIndex: 40 }}
        >
            <Toolbar className="flex justify-between items-center px-6 lg:px-8 min-h-[80px]">

                {/* Left Side: Actions */}
                <div className="flex items-center gap-2">

                    {/* Theme Toggle */}
                    <IconButton onClick={toggleTheme} className="bg-background-paper hover:bg-background shadow-sm border border-border rounded-lg w-10 h-10">
                        {mode === 'dark'
                            ? <LightMode className="text-orange-400" fontSize="small" />
                            : <DarkMode className="text-slate-600" fontSize="small" />
                        }
                    </IconButton>

                    {/* Language Menu Button */}
                    <IconButton
                        onClick={handleLangClick}
                        className="bg-background-paper hover:bg-background shadow-sm border border-border rounded-lg w-10 h-10"
                    >
                        <Language className="text-text-secondary" fontSize="small" />
                    </IconButton>

                    <Menu
                        anchorEl={langAnchorEl}
                        open={openLangMenu}
                        onClose={handleLangClose}
                        PaperProps={{
                            elevation: 0,
                            sx: {
                                overflow: 'visible',
                                filter: 'drop-shadow(0px 4px 12px rgba(0,0,0,0.1))',
                                mt: 1.5,
                                minWidth: 160,
                                borderRadius: 3,
                                border: '1px solid var(--color-border)',
                                bgcolor: 'background.paper',
                                '&:before': {
                                    content: '""',
                                    display: 'block',
                                    position: 'absolute',
                                    top: 0,
                                    left: 14,
                                    width: 10,
                                    height: 10,
                                    bgcolor: 'background.paper',
                                    transform: 'translateY(-50%) rotate(45deg)',
                                    zIndex: 0,
                                    borderTop: '1px solid var(--color-border)',
                                    borderLeft: '1px solid var(--color-border)',
                                },
                            },
                        }}
                        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
                        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
                    >
                        {config.supportedLanguages.map((langCode) => (
                            <MenuItem
                                key={langCode}
                                onClick={() => changeLanguage(langCode)}
                                selected={i18n.language === langCode}
                                className="gap-3 py-2"
                            >
                                <span className="text-xs font-bold text-text-secondary w-6 uppercase">{langCode}</span>
                                <ListItemText primary={languageNames[langCode] || langCode} primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 500 }} />
                                {i18n.language === langCode && <Check fontSize="small" color="primary" />}
                            </MenuItem>
                        ))}
                    </Menu>
                </div>

                {/* Right Side: Breadcrumbs */}
                <div className="flex items-center gap-4">
                    <Breadcrumbs aria-label="breadcrumb" separator={<span className="text-text-secondary">/</span>}>
                        <div className="flex items-center gap-2 bg-background-paper px-3 py-1.5 rounded-lg border border-border shadow-sm">
                            <Home fontSize="small" className="text-text-secondary" />
                            <Typography className="font-bold text-text-main text-sm">{t('dashboard')}</Typography>
                        </div>
                    </Breadcrumbs>
                </div>

            </Toolbar>
        </AppBar>
    );
};