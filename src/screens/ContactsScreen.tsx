import { useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../app/AppContext';
import { useI18n } from '../i18n';
import { contactPickerSupported, pickContacts } from '../lib/platform/emergency';
import { storage } from '../lib/platform/storage';
import './ContactsScreen.css';

type PermState = 'granted' | 'denied' | 'prompt';

async function queryPermission(name: 'camera' | 'geolocation'): Promise<PermState> {
  try {
    const status = await navigator.permissions.query({ name: name as PermissionName });
    return status.state;
  } catch {
    return 'prompt';
  }
}

/** شاشة 1 · إعداد لمرة واحدة: جهات الطوارئ والأذونات. */
export function ContactsScreen() {
  const { t } = useI18n();
  const { contacts, saveContacts, go } = useApp();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [camera, setCamera] = useState<PermState>('prompt');
  const [location, setLocation] = useState<PermState>('prompt');

  useEffect(() => {
    void queryPermission('camera').then(setCamera);
    void queryPermission('geolocation').then(setLocation);
  }, []);

  const add = (list: { name: string; phone: string }[]) =>
    saveContacts([...contacts, ...list.map((c) => ({ ...c, id: crypto.randomUUID() }))]);

  const onPick = async () => {
    try {
      add(await pickContacts());
    } catch {
      setAdding(true);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    add([{ name: name.trim() || phone.trim(), phone: phone.trim() }]);
    setName('');
    setPhone('');
    setAdding(false);
  };

  const askCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      s.getTracks().forEach((tr) => tr.stop());
      setCamera('granted');
    } catch {
      setCamera('denied');
    }
  };

  const askLocation = () =>
    navigator.geolocation?.getCurrentPosition(
      () => setLocation('granted'),
      () => setLocation('denied'),
    );

  const finish = () => {
    storage.set('onboarded', true);
    go('home');
  };

  return (
    <section className="sc contacts">
      <div className="top">
        <span className="pill">{t.setupOnce}</span>
        <button className="sub" onClick={finish}>
          {t.skip}
        </button>
      </div>
      <h2 className="h">{t.contactsTitle}</h2>
      <p className="sub" style={{ marginBottom: 16 }}>
        {t.contactsSub}
      </p>

      <div className="card">
        {contacts.length === 0 && !adding && <p className="sub ct-empty">{t.noContacts}</p>}
        {contacts.map((c) => (
          <div className="ct" key={c.id}>
            <span className="av">{c.name.trim().charAt(0)}</span>
            <div className="ct-info">
              {c.name}
              <small>
                <bdi dir="ltr">{c.phone}</bdi>
              </small>
            </div>
            <button
              className="ct-remove"
              aria-label={`${t.remove} ${c.name}`}
              onClick={() => saveContacts(contacts.filter((x) => x.id !== c.id))}
            >
              ×
            </button>
          </div>
        ))}

        {adding ? (
          <form className="ct-form" onSubmit={onSubmit}>
            <input placeholder={t.contactName} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <input
              placeholder={t.contactPhone}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              type="tel"
              dir="ltr"
              autoComplete="tel"
              required
            />
            <div className="ct-form-actions">
              <button type="submit" className="add">
                {t.save}
              </button>
              <button type="button" className="sub" onClick={() => setAdding(false)}>
                {t.cancel}
              </button>
            </div>
          </form>
        ) : (
          <button className="add" onClick={contactPickerSupported() ? onPick : () => setAdding(true)}>
            {contactPickerSupported() ? t.addContact : t.addManual}
          </button>
        )}
      </div>

      <div className="perm-label">{t.permissions}</div>
      <div className="card perms">
        <div className="perm">
          <div>
            {t.permCamera}
            <small>{t.permCameraSub}</small>
          </div>
          <button
            className={`tg ${camera === 'granted' ? '' : 'off'}`}
            role="switch"
            aria-checked={camera === 'granted'}
            aria-label={t.permCamera}
            onClick={askCamera}
          />
        </div>
        <div className="perm">
          <div>
            {t.permLocation}
            <small>{t.permLocationSub}</small>
          </div>
          <button
            className={`tg ${location === 'granted' ? '' : 'off'}`}
            role="switch"
            aria-checked={location === 'granted'}
            aria-label={t.permLocation}
            onClick={askLocation}
          />
        </div>
      </div>

      <div className="sp" />
      <button className="big red" onClick={finish}>
        {t.saveContinue}
      </button>
    </section>
  );
}
