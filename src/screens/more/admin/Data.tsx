import { useEffect, useState } from 'react';
import { account } from '../../../data/account.ts';
import { launch } from '../../../data/launch.ts';
import { OWNER_KEYS, offerOf, payUrl, type Launch } from '../../../domain/index.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { Button } from '../../../ui/Button.tsx';
import { Field } from '../../../ui/Field.tsx';
import { useShell } from '../../shared.ts';
import { useTask } from '../task.ts';

/** Los enlaces de Hotmart y quién responde por los datos. Lo mismo que `config/launch.ts`, sin tocar el código. */
export function Data({ products, onSaved }: { products: number[]; onSaved: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void launch.refresh().then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, []);
  const now = launch.use();
  return ready ? <Form start={now} products={products} onSaved={onSaved} /> : <p className="note" role="status">{t.checking}</p>;
}

function Form({ start, products, onSaved }: { start: Launch; products: number[]; onSaved: () => void }) {
  const { notify } = useShell();
  const [data, setData] = useState(start);
  const [product, setProduct] = useState('');
  const [price, setPrice] = useState(String(start.founder_price));
  const [tried, setTried] = useState(false);
  const { busy, error, go } = useTask();
  const wrong = { year: data.year.trim() !== '' && !payUrl(data.year), month: data.month.trim() !== '' && !payUrl(data.month), founder: data.founder.trim() !== '' && !(payUrl(data.founder) && offerOf(payUrl(data.founder))),
    price: data.founder.trim() !== '' && !(data.founder_price >= 1 && data.founder_price < 10_000), product: product.trim() !== '' && !/^\d{1,18}$/.test(product.trim()) };
  const save = () => {
    setTried(true);
    if (Object.values(wrong).some(Boolean)) return;
    go(async () => {
      launch.save(await account.admin('admin_launch', { p: { ...data, product } }));
      setProduct('');
      onSaved();
      notify(t.saved);
    });
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <p className="note">{t.dataNote}</p>
      <h2 className="quiet-head">{t.pay}</h2>
      <Field label={t.payYear} type="url" placeholder={t.payExample} value={data.year} onChange={(year) => setData({ ...data, year })} maxLength={300} {...(tried && wrong.year ? { error: t.payWrong } : {})} />
      <Field label={t.payMonth} type="url" placeholder={t.payExample} value={data.month} onChange={(month) => setData({ ...data, month })} maxLength={300} {...(tried && wrong.month ? { error: t.payWrong } : {})} />
      <Field label={t.payFounder} type="url" placeholder={t.payExample} hint={t.payFounderHint} value={data.founder} onChange={(founder) => setData({ ...data, founder })} maxLength={300} {...(tried && wrong.founder ? { error: payUrl(data.founder) ? t.payNoOffer : t.payWrong } : {})} />
      {data.founder.trim() !== '' && (
        <Field label={t.founderPrice} type="number" value={price} onChange={(text) => { setPrice(text); setData({ ...data, founder_price: Number(text.replace(',', '.')) }); }} {...(tried && wrong.price ? { error: t.founderPriceWrong } : {})} />
      )}
      <Field label={t.product} inputMode="numeric" value={product} onChange={setProduct} maxLength={18}
        hint={products.length ? t.products(products.join(', ')) : t.productHint} {...(tried && wrong.product ? { error: t.productWrong } : {})} />
      <h2 className="quiet-head">{t.legal}</h2>
      <p className="note">{t.legalNote}</p>
      {OWNER_KEYS.map((k) => (
        <Field key={k} label={t.owner[k]} {...(k === 'email' ? { type: 'email' as const } : {})} {...(t.examples[k] ? { placeholder: t.examples[k] } : {})}
          value={data.owner[k]} onChange={(text) => setData({ ...data, owner: { ...data.owner, [k]: text } })} maxLength={200} />
      ))}
      {error && <p className="field-error" role="alert">{error}</p>}
      <Button kind="primary" wide submit disabled={busy}>{busy ? t.saving : t.saveAll}</Button>
    </form>
  );
}
