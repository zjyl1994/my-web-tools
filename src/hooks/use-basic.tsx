import { useCallback, useEffect, useState, useRef } from 'react';
import { toast } from 'react-toastify';
import { useHotkeys } from 'react-hotkeys-hook';
import { Button, ButtonGroup } from '@/components/ui';
import { describeActionError } from '@/utils/action-error';
import { readLocalStorage, writeLocalStorage } from '@/utils/local-storage';
import { useSaveStoredValue, useStorageRepair } from '@/hooks/use-stored-state';
import { useBoundedHistoryState } from '@/hooks/use-history-state';

const STORAGE_KEY_PREFIX = 'textarea_history_';
const TEXTAREA_ROWS_KEY_PREFIX = 'textarea_rows_';

const CLIPBOARD_WRITE_ERROR = '无法写入剪贴板，请检查浏览器的剪贴板权限后重试。';
const CLIPBOARD_READ_ERROR = '无法读取剪贴板，请检查剪贴板权限，或直接手动粘贴。';
const STORAGE_SAVE_ERROR = '无法保存到本地：浏览器存储已满或被禁用。当前内容仍在页面中。';
const EDITOR_HOTKEY_OPTIONS = { enableOnContentEditable: true, enableOnFormTags: ['textbox'] as const, preventDefault: true } as const;

function reportStorageSaveError() {
    toast.error(STORAGE_SAVE_ERROR, { autoClose: 6000, toastId: 'storage-save-error' });
}

export const useCopy = (text: string) => {
    const [copied, setCopied] = useState(false);
    const timer = useRef<number | null>(null);

    useEffect(() => () => {
        if (timer.current) window.clearTimeout(timer.current);
    }, []);

    const copy = useCallback(() => {
        return navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            if (timer.current) window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 1600);
        }).catch((error: unknown) => {
            console.error(error);
            setCopied(false);
            toast.error(CLIPBOARD_WRITE_ERROR);
        });
    }, [text]);

    return { copy, copied };
};

const usePaste = (setInputValue: (value: string) => void) => {
    return useCallback(() => {
        return navigator.clipboard.readText()
            .then(text => setInputValue(text))
            .catch((error: unknown) => {
                console.error(error);
                toast.error(CLIPBOARD_READ_ERROR);
            });
    }, [setInputValue]);
};

const useActionCreater = (
    inputValue: string,
    setInputValue: (value: string) => void,
    onError?: (message: string) => void,
) => {
    return useCallback((action: (origin: string) => (string | Promise<string>)) => () => {
        const setResult = function (value: string) {
            onError?.('');
            setInputValue(value);
        };
        const reportError = (error: unknown) => {
            const message = describeActionError(error, inputValue);
            if (onError) onError(message);
            else toast.error(message, { autoClose: false });
        };
        try {
            const result = action(inputValue);
            if (typeof result === "string") {
                setResult(result);
            } else {
                result.then(text => setResult(text)).catch((error: unknown) => {
                    console.error(error);
                    reportError(error);
                });
            }
        } catch (error) {
            console.error(error);
            reportError(error);
        }
    }, [inputValue, setInputValue, onError]);
};

export const useBasic = (defaultValue: string, historyType: string, inlineErrors = false) => {
    const [actionError, setActionError] = useState('');
    const storageKey = historyType ? `${STORAGE_KEY_PREFIX}${historyType}` : null;
    const [stored] = useState(() => storageKey === null ? {} : readLocalStorage(storageKey, (raw) => {
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed === 'string') return { value: parsed };
    }));
    useStorageRepair(stored.repair);
    const { state, set, undo: undoState, redo: redoState, canUndo, canRedo } = useBoundedHistoryState(stored.value ?? defaultValue);
    const value = state;
    const undo = useCallback(() => { setActionError(''); undoState(); }, [undoState]);
    const redo = useCallback(() => { setActionError(''); redoState(); }, [redoState]);

    useSaveStoredValue(storageKey, value, JSON.stringify, reportStorageSaveError);

    const setValue = useCallback((newValue: string, options?: { coalesce?: boolean }) => {
        setActionError('');
        set(newValue, Boolean(options?.coalesce));
    }, [set]);

    const clearActionError = useCallback(() => setActionError(''), []);

    const action = useActionCreater(value, setValue, inlineErrors ? setActionError : undefined);
    const { copy, copied } = useCopy(value);
    const paste = usePaste(setValue);

    const functionButtonGroup = <>
        <ButtonGroup>
            <Button variant="light" onClick={paste}>粘贴</Button>
            <Button variant="light" onClick={copy}>{copied ? '已复制' : '复制'}</Button>
            <Button variant="light" onClick={undo} disabled={!canUndo}>撤销</Button>
            <Button variant="light" onClick={redo} disabled={!canRedo}>重做</Button>
            <Button variant="light" onClick={() => setValue('')}>清空</Button>
        </ButtonGroup>
        <span className="app-visually-hidden" role="status">{copied ? '已复制到剪贴板' : ''}</span>
    </>;

    useHotkeys('mod+z', undo, EDITOR_HOTKEY_OPTIONS);
    useHotkeys(['mod+shift+z', 'mod+y'], redo, EDITOR_HOTKEY_OPTIONS);

    return { value, setValue, action, actionError, clearActionError, copy, paste, undo, redo, canUndo, canRedo, functionButtonGroup };
}


export const useTextareaResize = <T extends HTMLElement = HTMLTextAreaElement>(textareaType: string, defaultRows: number) => {
    const storageKey = `${TEXTAREA_ROWS_KEY_PREFIX}${textareaType}`;
    const defaultVisibleRows = useCallback(() => {
        const lineSize = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.5;
        const availableRows = Math.max(8, Math.floor((window.innerHeight - 360) / lineSize));
        return Math.min(defaultRows, window.innerWidth <= 800 ? 12 : defaultRows, availableRows);
    }, [defaultRows]);
    const [stored] = useState(() => readLocalStorage(storageKey, (raw) => {
        const value = Number(raw);
        if (/^[1-9]\d*$/.test(raw) && Number.isSafeInteger(value)) return { value };
    }));
    const [rows, setRows] = useState(() => stored.value ?? defaultVisibleRows());
    useStorageRepair(stored.repair);
    const textareaRef = useRef<T | null>(null);
    const lineHeight = useRef(0);
    const currentRows = useRef(rows);
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);
    const lastHeight = useRef(0);
    const stableHeightCount = useRef(0);

    // 防抖函数
    const debounce = useCallback((func: () => void, delay: number) => {
        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }
        debounceTimer.current = setTimeout(func, delay);
    }, []);

    // 计算最大允许的行数（基于可视区高度）
    const getMaxRows = useCallback(() => {
        const viewportHeight = window.innerHeight;
        // 预留一些空间给其他UI元素（如按钮、导航等），假设预留200px
        const availableHeight = viewportHeight - 200;
        const maxRows = Math.floor(availableHeight / lineHeight.current);
        // 确保最大行数不少于默认行数
        return Math.max(maxRows, defaultRows);
    }, [defaultRows]);

    // 设置ResizeObserver，只在组件挂载时执行一次
    useEffect(() => {
        const observer = new ResizeObserver(entries => {
            debounce(() => {
                for (const entry of entries) {
                    const newHeight = entry.contentRect.height;
                    
                    // 防止触摸板等微小变化触发resize
                    const heightDiff = Math.abs(newHeight - lastHeight.current);
                    const minHeightChange = lineHeight.current * 0.5; // 至少半行高度的变化才认为是有效的
                    
                    if (heightDiff < minHeightChange) {
                        return; // 忽略微小的高度变化
                    }
                    
                    // 检查高度是否稳定（连续几次测量都是相同值）
                    if (Math.abs(newHeight - lastHeight.current) < 2) {
                        stableHeightCount.current++;
                    } else {
                        stableHeightCount.current = 0;
                        lastHeight.current = newHeight;
                    }
                    
                    // 只有高度稳定了至少2次测量才进行更新
                    if (stableHeightCount.current < 2) {
                        return;
                    }
                    
                    const calculatedRows = Math.round(newHeight / lineHeight.current);
                    
                    if (calculatedRows > 0 && calculatedRows !== currentRows.current) {
                        // 应用最大高度限制
                        const maxRows = getMaxRows();
                        const finalRows = Math.min(calculatedRows, maxRows);
                        
                        if (finalRows !== currentRows.current) {
                            currentRows.current = finalRows;
                            setRows(finalRows);
                            writeLocalStorage(storageKey, finalRows.toString());
                            lastHeight.current = newHeight;
                            stableHeightCount.current = 0; // 重置稳定计数
                        }
                    }
                }
            }, 200); // 增加到200ms防抖延迟，减少触摸板误触
        });

        if (textareaRef.current) {
            // 获取实际行高
            const style = window.getComputedStyle(textareaRef.current);
            lineHeight.current = parseFloat(style.lineHeight) || 24;

            const maxRows = getMaxRows();
            if (currentRows.current > maxRows) {
                currentRows.current = maxRows;
                setRows(maxRows);
            }
            
            // 初始化当前高度
            lastHeight.current = textareaRef.current.getBoundingClientRect().height;

            observer.observe(textareaRef.current);
        }

        // 监听窗口大小变化，重新计算最大行数
        const handleResize = () => {
            debounce(() => {
                const maxRows = getMaxRows();
                if (currentRows.current > maxRows) {
                    currentRows.current = maxRows;
                    setRows(maxRows);
                    writeLocalStorage(storageKey, maxRows.toString());
                }
            }, 100);
        };

        window.addEventListener('resize', handleResize);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', handleResize);
            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }
        };
    }, [storageKey, debounce, getMaxRows]); // 移除rows依赖，避免无限循环

    // 同步currentRows.current与rows状态
    useEffect(() => {
        currentRows.current = rows;
    }, [rows]);

    const resetRows = () => {
        const initialRows = defaultVisibleRows();
        setRows(initialRows);
        currentRows.current = initialRows;
        writeLocalStorage(storageKey, null);
    };

    return { rows, textareaRef, resetRows };
};
