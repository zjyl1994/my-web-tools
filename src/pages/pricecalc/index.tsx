import { useState } from 'react';
import { showUndoToast } from '@/components/ui/undo-toast';
import EditorActions from '@/components/ui/editor-actions';
import { Button, Card, Form, Table } from '@/components/ui';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import { numericInput } from '@/utils/numeric-input';
import { useStoredList } from '@/hooks/use-stored-state';
import '@/components/layout/records.css';

interface PriceItem {
  price: number;
  unitNum: number;
  netContent: number;
  unitPrice: number;
}

const STORAGE_NAME = 'price_calc_items';
const CALC_PREC = 4;

function decodePriceItem(item: unknown): PriceItem | undefined {
  if (!item || typeof item !== 'object') return;
  const { price, unitNum, netContent = 1, unitPrice } = item as Partial<PriceItem>;
  const valid = typeof price === 'number' && Number.isFinite(price) && price >= 0
    && typeof unitNum === 'number' && Number.isSafeInteger(unitNum) && unitNum > 0
    && typeof netContent === 'number' && Number.isFinite(netContent) && netContent > 0
    && typeof unitPrice === 'number' && Number.isFinite(unitPrice) && unitPrice >= 0;
  if (!valid) return;
  // Older records used the quantity as the total net amount.
  return 'netContent' in item ? item as PriceItem : { price, unitNum, netContent, unitPrice };
}

export default function PriceCalcPage() {
  const [price, setPrice] = useState('0');
  const [unitNum, setUnitNum] = useState('1');
  const [netContent, setNetContent] = useState('100');
  const [priceList, setPriceList] = useStoredList(STORAGE_NAME, decodePriceItem);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const priceInput = numericInput(price, '总价');
  const quantity = numericInput(unitNum, '份数', { positive: true, integer: true });
  const content = numericInput(netContent, '每份净含量', { positive: true });
  const divisor = quantity.value !== null && content.value !== null ? quantity.value * content.value : null;
  const raw = priceInput.value !== null && divisor !== null ? priceInput.value / divisor : null;
  const unitPrice = raw !== null && Number.isFinite(raw) && Number.isFinite(divisor) && divisor !== 0 ? raw : null;
  const minUnitPrice = Math.min(...priceList.map((item) => item.unitPrice));

  function savePrice() {
    if (unitPrice === null || priceInput.value === null || quantity.value === null || content.value === null) return;
    const item = { price: priceInput.value, unitNum: quantity.value, netContent: content.value, unitPrice };
    setPriceList((current) => [item, ...current]);
  }

  function deleteItem(index: number) {
    const removed = priceList[index];
    if (!removed) return;
    setPriceList((current) => current.filter((item) => item !== removed));
    showUndoToast('已删除一条比价记录', () => restoreItem(removed, index));
  }

  function restoreItem(item: PriceItem, index: number) {
    setPriceList((current) => {
      if (current.includes(item)) return current;
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, item);
      return next;
    });
  }

  function clearList() {
    setPriceList([]);
    setClearConfirmOpen(false);
  }

  const fields = [
    { id: 'price-total', label: '总价（元）', value: price, setValue: setPrice, error: priceInput.error, step: 'any', min: '0' },
    { id: 'price-quantity', label: '份数', value: unitNum, setValue: setUnitNum, error: quantity.error, step: '1', min: '1' },
    { id: 'price-content', label: '每份净含量', value: netContent, setValue: setNetContent, error: content.error, step: 'any', min: '0' },
  ];

  return (
    <div className="records-layout">
      <Card>
        <Card.Body>
          <Card.Title>商品信息</Card.Title>
          <p className="ui-helper-text">比较不同商品时，请统一净含量单位，例如都使用 g 或 mL。</p>
          {fields.map((field) => <Form.Group key={field.id}>
            <Form.Label htmlFor={field.id}>{field.label}</Form.Label>
            <Form.Control id={field.id} type="number" min={field.min} step={field.step} value={field.value} onChange={(event) => field.setValue(event.target.value)} aria-invalid={Boolean(field.error)} aria-describedby={field.error ? `${field.id}-error` : undefined} />
            {field.error && <p id={`${field.id}-error`} className="ui-field-error" aria-live="polite">{field.error}</p>}
          </Form.Group>)}
          <Form.Group>
            <Form.Label htmlFor="price-result">单价（元 / 单位净含量）</Form.Label>
            <Form.Control id="price-result" className="ui-result-field ui-result-field--single" value={unitPrice === null ? '' : unitPrice.toFixed(CALC_PREC)} placeholder="等待有效输入" readOnly />
            {raw !== null && unitPrice === null && <p className="ui-field-error" role="alert">数值超出可计算范围，请调整输入。</p>}
          </Form.Group>
          <EditorActions editing={<Button disabled={!priceList.length} onClick={() => setClearConfirmOpen(true)}>清空记录</Button>}>
            <Button variant="primary" disabled={unitPrice === null} onClick={savePrice}>保存记录</Button>
          </EditorActions>
        </Card.Body>
      </Card>
      <Card>
        <Card.Body>
          <Card.Title>比价记录列表</Card.Title>
          <Table>
            <thead><tr><th>总价</th><th>份数</th><th>净含量</th><th>单价</th><th aria-label="操作" /></tr></thead>
            <tbody>
              {priceList.length === 0 && <tr><td colSpan={5} className="empty-records">还没有比价记录，填入商品信息后保存。</td></tr>}
              {priceList.map((item, index) => <tr key={index}>
                <td>{item.price}</td><td>{item.unitNum}</td><td>{item.netContent}</td>
                <td className={item.unitPrice === minUnitPrice ? 'best-price' : undefined}>{item.unitPrice.toFixed(CALC_PREC)}{item.unitPrice === minUnitPrice && '（最便宜）'}</td>
                <td><button type="button" className="btn-close" aria-label={`删除第 ${index + 1} 条比价记录`} onClick={() => deleteItem(index)} /></td>
              </tr>)}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
      <ConfirmDialog
        open={clearConfirmOpen}
        title="清空比价记录"
        message="所有已保存的比价记录都会从本机移除，此操作无法撤销。"
        confirmLabel="清空记录"
        onConfirm={clearList}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}
