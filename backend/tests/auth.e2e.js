import axios from 'axios';
import { start } from '../src/app.js';

async function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function run() {
  process.env.PORT = process.env.PORT || '5051';
  delete process.env.MONGODB_URI;
  const base = `http://localhost:${process.env.PORT}`;
  let passed = 0, failed = 0;

  const assert = (cond, msg) => {
    if (!cond) {
      console.error('FAIL:', msg);
      failed++;
    } else {
      console.log('OK  :', msg);
      passed++;
    }
  };

  await start();
  await wait(200);

  {
    const r = await axios.get(`${base}/health`);
    assert(r.status === 200 && r.data?.status === 'ok', 'health endpoint ok');
  }

  {
    try {
      await axios.post(`${base}/api/auth/signup`, {
        name: 'Bad Phone',
        password: 'secret1',
        phone: '12-34',
        countryCode: '+1'
      });
      assert(false, 'signup rejects invalid phone');
    } catch (e) {
      const msg = e?.response?.data?.error;
      assert(String(msg).toLowerCase().includes('invalid phone'), 'invalid phone error message');
    }
  }

  let tokenEmail, userEmail;
  {
    const r = await axios.post(`${base}/api/auth/signup`, {
      name: 'Alice',
      email: 'alice@example.com',
      password: 'secret1'
    });
    tokenEmail = r.data.token;
    userEmail = r.data.user;
    assert(Boolean(tokenEmail) && userEmail?.email === 'alice@example.com', 'signup with email');
  }

  {
    try {
      await axios.post(`${base}/api/auth/signup`, {
        name: 'Another',
        email: 'alice@example.com',
        password: 'secret1'
      });
      assert(false, 'duplicate email rejected');
    } catch (e) {
      const msg = e?.response?.data?.error;
      assert(String(msg).toLowerCase().includes('email') && String(msg).toLowerCase().includes('in use'), 'duplicate email message');
    }
  }

  let tokenPhone, userPhone;
  {
    const r = await axios.post(`${base}/api/auth/signup`, {
      name: 'Bob',
      phone: '9876543210',
      countryCode: '+91',
      password: 'secret1'
    });
    tokenPhone = r.data.token;
    userPhone = r.data.user;
    assert(Boolean(tokenPhone) && userPhone?.phone === '9876543210', 'signup with phone');
  }

  {
    try {
      await axios.post(`${base}/api/auth/signup`, {
        name: 'Another Bob',
        phone: '9876543210',
        countryCode: '+91',
        password: 'secret1'
      });
      assert(false, 'duplicate phone rejected');
    } catch (e) {
      const msg = e?.response?.data?.error;
      assert(String(msg).toLowerCase().includes('phone') && String(msg).toLowerCase().includes('in use'), 'duplicate phone message');
    }
  }

  {
    const r = await axios.post(`${base}/api/auth/login`, {
      email: 'alice@example.com',
      password: 'secret1'
    });
    assert(Boolean(r.data?.token) && r.data?.user?.email === 'alice@example.com', 'login with email');
  }

  {
    const r = await axios.post(`${base}/api/auth/login`, {
      phone: '9876543210',
      password: 'secret1'
    });
    assert(Boolean(r.data?.token) && r.data?.user?.phone === '9876543210', 'login with phone');
  }

  {
    try {
      await axios.post(`${base}/api/auth/login`, {
        email: 'alice@example.com',
        password: 'wrong'
      });
      assert(false, 'invalid password rejected');
    } catch (e) {
      const msg = e?.response?.data?.error;
      assert(String(msg).toLowerCase().includes('invalid credentials'), 'invalid credentials message');
    }
  }

  console.log(`\nPassed: ${passed}, Failed: ${failed}`);
  if (failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
