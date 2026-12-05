import { useEffect, useState, type ReactNode } from 'react';
import ToolIcon from '@/components/layout/tool-icon';
import { Button, Card, Form } from '@/components/ui';
import CopyButton from '@/components/ui/copy-button';
import {
  daysBetween, formatCalendarDate, localDateValue, parseCalendarDate, shiftCalendarDate, type DateUnit,
} from './utils';
import './style.css';

function useToday() {
  const [today, setToday] = useState(() => localDateValue());

  useEffect(() => {
    let timer: number;
    function updateToday() {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(localDateValue(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(updateToday, midnight.getTime() - now.getTime());
    }
    updateToday();
    window.addEventListener('focus', updateToday);
    document.addEventListener('visibilitychange', updateToday);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', updateToday);
      document.removeEventListener('visibilitychange', updateToday);
    };
  }, []);

  return today;
}

function DateField({ id, label, value, onChange, today }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  today?: string;
}) {
  const date = parseCalendarDate(value);
  const [edited, setEdited] = useState(false);
  const invalid = !date && Boolean(value.trim()) && (edited || value.trim().length >= 10);

  function setValue(next: string) {
    setEdited(false);
    onChange(next);
  }

  return <div className="datecalc-field">
    <Form.Label htmlFor={id}>{label}</Form.Label>
    <div className="datecalc-field-row">
      <div className="datecalc-date-entry">
        <Form.Control id={id} value={value} placeholder="YYYY-MM-DD" autoComplete="off" spellCheck={false}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => setEdited(true)} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined} />
        <label className="datecalc-picker">
          <ToolIcon name="calendar" />
          <input type="date" aria-label={`选择${label}`} min="0001-01-01" max="9999-12-31"
            value={date ? formatCalendarDate(date).value : ''}
            onChange={(event) => setValue(event.target.value)} />
        </label>
      </div>
      {today !== undefined && <Button onClick={() => setValue(today)} aria-label={`${label}填入今天`}>今天</Button>}
    </div>
    {invalid && <p id={`${id}-error`} className="datecalc-error">请输入有效的 YYYY-MM-DD 日期。</p>}
  </div>;
}

function signedDays(days: number) {
  return `${days > 0 ? '+' : ''}${days} 天`;
}

function relativeDays(days: number) {
  if (days === 0) return '就是今天';
  return days > 0 ? `还有 ${days} 天` : `已过去 ${Math.abs(days)} 天`;
}

function DateResult({ label, value, caption, placeholder, suffix }: {
  label: string;
  value: string;
  caption?: string;
  placeholder: string;
  suffix?: ReactNode;
}) {
  return <div className="datecalc-result">
    <div className="datecalc-result-content">
      <div className="datecalc-result-label">{label}</div>
      <div aria-live="polite" aria-atomic="true">
        {value
          ? <div className="datecalc-result-main"><strong>{value}</strong>{suffix}</div>
          : <div className="datecalc-result-placeholder">{placeholder}</div>}
        {caption && <div className="datecalc-result-caption">{caption}</div>}
      </div>
    </div>
    {value && <CopyButton text={value} ariaLabel={`复制${label}`} iconOnly className="datecalc-copy" />}
  </div>;
}

export default function DateCalcPage() {
  const today = useToday();
  const todayDate = parseCalendarDate(today);
  const [base, setBase] = useState(() => localDateValue());
  const [offset, setOffset] = useState('');
  const [unit, setUnit] = useState<DateUnit>('day');
  const [target, setTarget] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');

  const baseDate = parseCalendarDate(base);
  const targetDate = parseCalendarDate(target);
  const startDate = parseCalendarDate(start);
  const endDate = parseCalendarDate(end);
  const offsetText = offset.trim();
  const amount = /^[+-]?\d+$/.test(offsetText) ? Number(offsetText) : null;
  const shifted = baseDate && amount !== null ? shiftCalendarDate(baseDate, amount, unit) : null;
  const shiftedDate = shifted ? formatCalendarDate(shifted) : null;
  const offsetPending = ['', '+', '-'].includes(offsetText);
  const offsetError = !offsetPending && amount === null ? '请输入整数，例如 30 或 -7。'
    : amount !== null && (!Number.isSafeInteger(amount) || (baseDate && !shifted)) ? '推算日期超出 0001 至 9999 年。' : '';
  const targetDays = todayDate && targetDate ? daysBetween(todayDate, targetDate) : null;
  const interval = startDate && endDate ? daysBetween(startDate, endDate) : null;
  const shiftedDays = todayDate && shifted ? daysBetween(todayDate, shifted) : null;

  return <div className="datecalc">
    <div className="datecalc-today"><ToolIcon name="calendar" /><span>今天</span><time dateTime={today}>{today}</time>
      {todayDate && <span>{formatCalendarDate(todayDate).weekday}</span>}
    </div>
    <div className="datecalc-grid">
      <Card className="datecalc-shift" aria-labelledby="datecalc-shift-title">
        <Card.Header><h2 id="datecalc-shift-title">日期推算</h2></Card.Header>
        <Card.Body>
          <div className="datecalc-shift-fields">
            <DateField id="datecalc-base" label="基准日期" value={base} onChange={setBase} today={today} />
            <div className="datecalc-field">
              <Form.Label htmlFor="datecalc-offset">加减数量</Form.Label>
              <div className="datecalc-field-row datecalc-offset-row">
                <Form.Control id="datecalc-offset" value={offset} onChange={(event) => setOffset(event.target.value)}
                  placeholder="例如 30 或 -7" autoComplete="off" aria-invalid={Boolean(offsetError)} aria-describedby="datecalc-offset-help" />
                <select aria-label="加减单位" className="ui-control" value={unit} onChange={(event) => setUnit(event.target.value as DateUnit)}>
                  <option value="day">天</option><option value="month">月</option><option value="year">年</option>
                </select>
              </div>
              <p id="datecalc-offset-help" className={offsetError ? 'datecalc-error' : 'ui-helper-text'}>
                {offsetError || (unit === 'day' ? '正数往后，负数往前。' : '目标月份没有同一天时，取该月最后一天。')}
              </p>
            </div>
          </div>
          <DateResult label="推算日期" value={shiftedDate?.value ?? ''} placeholder="输入加减数量后查看结果"
            suffix={shiftedDate && <span>{shiftedDate.weekday}</span>}
            caption={shiftedDays !== null ? relativeDays(shiftedDays) : undefined} />
        </Card.Body>
      </Card>

      <Card aria-labelledby="datecalc-relative-title">
        <Card.Header><h2 id="datecalc-relative-title">距今天数</h2></Card.Header>
        <Card.Body>
          <DateField id="datecalc-target" label="目标日期" value={target} onChange={setTarget} />
          <DateResult label="距今天数" value={targetDays !== null ? signedDays(targetDays) : ''}
            caption={targetDays !== null ? relativeDays(targetDays) : undefined} placeholder="选择或输入目标日期" />
        </Card.Body>
      </Card>

      <Card aria-labelledby="datecalc-interval-title">
        <Card.Header><h2 id="datecalc-interval-title">日期间隔</h2>
          <Button disabled={!start && !end} onClick={() => { setStart(end); setEnd(start); }}>交换日期</Button>
        </Card.Header>
        <Card.Body>
          <div className="datecalc-interval-fields">
            <DateField id="datecalc-start" label="开始日期" value={start} onChange={setStart} today={today} />
            <DateField id="datecalc-end" label="结束日期" value={end} onChange={setEnd} today={today} />
          </div>
          <DateResult label="结束日期 − 开始日期" value={interval !== null ? signedDays(interval) : ''}
            placeholder="输入两个日期后查看差值" />
        </Card.Body>
      </Card>
    </div>
  </div>;
}
