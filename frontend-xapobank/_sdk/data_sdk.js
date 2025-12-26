// Minimal data_sdk shim used by the frontend. Proxies to backend REST API.
(function(){
  window.dataSdk = {
    async init(handler) {
      this._handler = handler;
      try {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const query = user && user.id ? `?userId=${encodeURIComponent(user.id)}` : '';
        const res = await fetch('/api/transactions' + query, {
          headers: {
            ...(token ? { Authorization: 'Bearer ' + token } : {})
          }
        });
        const json = await res.json();
        if (json && json.isOk) {
          if (handler && typeof handler.onDataChanged === 'function') handler.onDataChanged(json.data);
        }
        return { isOk: true };
      } catch (err) {
        console.error('dataSdk.init error', err);
        return { isOk: false, error: err };
      }
    },
    async create(transaction) {
      try {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        // attach user info client-side as fallback
        if (user && user.id) {
          transaction.userId = transaction.userId || user.id;
          transaction.userEmail = transaction.userEmail || user.email;
          transaction.userName = transaction.userName || user.name;
        }
        const res = await fetch('/api/transactions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: 'Bearer ' + token } : {})
          },
          body: JSON.stringify(transaction)
        });
        const json = await res.json();
        if (json && json.isOk) {
          // call handler to refresh data
          if (this._handler && typeof this._handler.onDataChanged === 'function') {
            // fetch latest
            const list = await (await fetch('/api/transactions')).json();
            if (list && list.isOk) this._handler.onDataChanged(list.data);
          }
          return json;
        }
        return { isOk: false, error: json };
      } catch (err) {
        console.error('dataSdk.create error', err);
        return { isOk: false, error: err };
      }
    }
  };
})();
