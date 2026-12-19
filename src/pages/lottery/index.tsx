import ToolIcon from '@/components/layout/tool-icon';
import { Button, Card, ListGroup } from '@/components/ui';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import { showUndoToast } from '@/components/ui/undo-toast';

import './style.css';

import { useBasic } from '@/hooks/use-basic';
import { useStoredList } from '@/hooks/use-stored-state';
import { superLottoGen, markSixGen } from './utils.ts';
import { useState } from 'react';

const STORAGE_KEY = 'lottery_codes';

function decodeLotteryCode(item: unknown) {
    if (typeof item !== 'string') return;
    const code = item.trim();
    if (/^\d{2}(?: \d{2}){5}$/.test(code) || /^\d{2}(?: \d{2}){4} \+ \d{2} \d{2}$/.test(code)) return code;
}

const LotteryGen: React.FC = () => {
    const [codeList, setCodeList] = useStoredList(STORAGE_KEY, decodeLotteryCode, true);
    const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
    const [initialCode] = useState(() => superLottoGen());
    const { value, action } = useBasic(initialCode, '');

    const saveCode = () => setCodeList(prev => [...new Set([value, ...prev])]);

    const cleanList = () => {
        setCodeList([]);
        setClearConfirmOpen(false);
    };

    const deleteCode = (index: number) => {
        const removed = codeList[index];
        if (!removed) return;
        setCodeList(prev => prev.filter((_, i) => i !== index));
        showUndoToast('已删除一组收藏号码', () => {
            setCodeList(prev => {
                if (prev.includes(removed)) return prev;
                const newList = [...prev];
                newList.splice(Math.min(index, newList.length), 0, removed);
                return newList;
            });
        });
    };

    const saved = codeList.includes(value);
    return (
        <div className="lottery">
            <Card>
                <Card.Body>
                    <div className="lottery-heading">
                        <strong>{value.includes('+') ? '大乐透' : '六合彩'}</strong>
                        <Button onClick={saveCode} disabled={saved}>
                            <ToolIcon name={saved ? 'check' : 'star'} />{saved ? '已收藏' : '收藏号码'}
                        </Button>
                    </div>
                    <output className="lottery-result" aria-label={value}>
                        {value.split(' ').map((number, index) =>
                            <span key={index} className={number === '+' ? 'lottery-plus' : undefined}>{index > 0 && ' '}{number}</span>
                        )}
                    </output>
                    <div className="lottery-actions">
                        <Button variant="primary" onClick={action(superLottoGen)}>生成大乐透</Button>
                        <Button onClick={action(markSixGen)}>生成六合彩</Button>
                    </div>
                </Card.Body>
            </Card>
            {codeList.length > 0 && (
                <Card>
                    <Card.Header>
                        <div className="lottery-heading">
                            <span>收藏号码 · {codeList.length} 组</span>
                            <Button onClick={() => setClearConfirmOpen(true)}>清空收藏</Button>
                        </div>
                    </Card.Header>
                    <ListGroup variant="flush">
                        {codeList.map((item, index) =>
                            <ListGroup.Item key={item} className="lottery-heading">
                                <span className="font-monospace">{item}</span>
                                <button type="button" className="btn-close" aria-label={`删除号码 ${item}`} onClick={() => deleteCode(index)} />
                            </ListGroup.Item>
                        )}
                    </ListGroup>
                </Card>
            )}

            <ConfirmDialog
                open={clearConfirmOpen}
                title="清空已保存的号码"
                message="所有已收藏的号码都会从本机移除，此操作无法撤销。"
                confirmLabel="清空收藏"
                onConfirm={cleanList}
                onCancel={() => setClearConfirmOpen(false)}
            />
        </div>
    )
}

export default LotteryGen
