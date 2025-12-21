import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Typography, Tabs, Tab } from '@mui/material';
import { Settings, Telegram, Build } from '@mui/icons-material'; // أي أيقونات مناسبة
import { TelegramSettingsForm } from '../components/TelegramSettingsForm';

interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
}

const TabPanel = (props: TabPanelProps) => {
    const { children, value, index, ...other } = props;
    return (
        <div role="tabpanel" hidden={value !== index} {...other} className="animate-fade-in">
            {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
        </div>
    );
};

export const SettingsPage = () => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState(0);

    return (
        <div className="flex flex-col gap-6 animate-fade-in pb-10">

            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
                    <Settings className="text-primary" /> {t('settings_page_title') || 'System Settings'}
                </h1>
                <p className="text-text-secondary text-sm">
                    {t('settings_page_subtitle') || 'Manage system configurations and third-party integrations.'}
                </p>
            </div>

            {/* Tabs Navigation */}
            <Box sx={{ borderBottom: 1, borderColor: 'var(--color-border)' }}>
                <Tabs
                    value={activeTab}
                    onChange={(_, v) => setActiveTab(v)}
                    textColor="primary"
                    indicatorColor="primary"
                    variant="scrollable"
                    scrollButtons="auto"
                >
                    <Tab
                        icon={<Telegram />}
                        iconPosition="start"
                        label="Telegram Integration"
                        sx={{ fontWeight: 'bold', textTransform: 'none' }}
                    />

                    {/* Placeholder for future tabs */}
                    <Tab
                        icon={<Build />}
                        iconPosition="start"
                        label="General (Coming Soon)"
                        disabled
                        sx={{ textTransform: 'none' }}
                    />
                </Tabs>
            </Box>

            {/* --- Tab 1: Telegram --- */}
            <TabPanel value={activeTab} index={0}>
                <TelegramSettingsForm />
            </TabPanel>

            {/* --- Tab 2: General (Future) --- */}
            <TabPanel value={activeTab} index={1}>
                <Typography>General settings will be here...</Typography>
            </TabPanel>

        </div>
    );
};