import React, { useEffect, useState } from 'react';
import { formatEther, parseEther } from 'ethers';
import { getContract } from './utils';

export default function App() {
  const [account, setAccount] = useState(null);
  const [status, setStatus] = useState('');
  const [form, setForm] = useState({ title: '', description: '', goal: '', days: '7' });
  const [campaignId, setCampaignId] = useState('');
  const [campaign, setCampaign] = useState(null);

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.request({ method: 'eth_accounts' }).then(accs => {
        if (accs.length) setAccount(accs[0]);
      });
      window.ethereum.on('accountsChanged', (accs) => setAccount(accs[0] || null));
    }
  }, []);

  async function connect() {
    const accs = await window.ethereum.request({ method: 'eth_requestAccounts' });
    setAccount(accs[0]);
  }

  async function createCampaign(e) {
    e.preventDefault();
    try {
      const c = await getContract();
      const goalWei = parseEther(form.goal || '0');
      const now = Math.floor(Date.now() / 1000);
      const deadline = now + parseInt(form.days || '7') * 24 * 60 * 60;
      const tx = await c.createCampaign(form.title, form.description, goalWei, deadline);
      setStatus('Creating campaign...');
      const rc = await tx.wait();
      const id = rc.logs[0].args.id.toString();
      setStatus(`Campaign created with id ${id}`);
      setCampaignId(id);
    } catch (e) {
      setStatus(e.shortMessage || e.message);
    }
  }

  async function fetchCampaign() {
    try {
      const c = await getContract();
      const data = await c.getCampaign(Number(campaignId));
      setCampaign({
        owner: data.owner,
        title: data.title,
        description: data.description,
        goal: data.goal,
        deadline: Number(data.deadline),
        raised: data.raised,
        withdrawn: data.withdrawn
      });
    } catch (e) { setStatus(e.shortMessage || e.message); }
  }

  async function donate(amountEth) {
    try {
      const c = await getContract();
      const tx = await c.donate(Number(campaignId), { value: parseEther(amountEth) });
      setStatus('Donating...');
      await tx.wait();
      setStatus('Donation confirmed');
      fetchCampaign();
    } catch (e) { setStatus(e.shortMessage || e.message); }
  }

  async function withdraw() {
    try {
      const c = await getContract();
      const tx = await c.withdraw(Number(campaignId));
      setStatus('Withdrawing...');
      await tx.wait();
      setStatus('Withdrawn');
      fetchCampaign();
    } catch (e) { setStatus(e.shortMessage || e.message); }
  }

  async function refund() {
    try {
      const c = await getContract();
      const tx = await c.refund(Number(campaignId));
      setStatus('Refunding...');
      await tx.wait();
      setStatus('Refunded');
      fetchCampaign();
    } catch (e) { setStatus(e.shortMessage || e.message); }
  }

  return (
    <div style={{ maxWidth: 900, margin: '24px auto', padding: 16, fontFamily: 'system-ui' }}>
      <h1>DecentraFund</h1>
      <p>A transparent crowdfunding DApp on Ethereum</p>

      {!account ? (
        <button onClick={connect}>Connect MetaMask</button>
      ) : (
        <div>Connected: <code>{account}</code></div>
      )}

      <hr />

      <h2>Create a Campaign</h2>
      <form onSubmit={createCampaign} style={{ display: 'grid', gap: 8 }}>
        <input placeholder="Title" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} required />
        <textarea placeholder="Description" value={form.description} onChange={e=>setForm({...form, description:e.target.value})} required />
        <input type="number" step="0.0001" placeholder="Goal in ETH" value={form.goal} onChange={e=>setForm({...form, goal:e.target.value})} required />
        <input type="number" placeholder="Duration (days)" value={form.days} onChange={e=>setForm({...form, days:e.target.value})} />
        <button type="submit">Create</button>
      </form>

      <hr />

      <h2>Find Campaign</h2>
      <div style={{ display: 'flex', gap: 8 }}>
        <input placeholder="Campaign ID" value={campaignId} onChange={e=>setCampaignId(e.target.value)} />
        <button onClick={fetchCampaign}>Load</button>
      </div>

      {campaign && (
        <div style={{ marginTop: 12, padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
          <h3>{campaign.title}</h3>
          <p>{campaign.description}</p>
          <p><b>Owner:</b> {campaign.owner}</p>
          <p><b>Goal:</b> {Number(formatEther(campaign.goal))} ETH</p>
          <p><b>Raised:</b> {Number(formatEther(campaign.raised))} ETH</p>
          <p><b>Deadline:</b> {new Date(campaign.deadline * 1000).toLocaleString()}</p>
          <p><b>Withdrawn:</b> {campaign.withdrawn ? 'Yes' : 'No'}</p>

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => donate('0.1')}>Donate 0.1 ETH</button>
            <button onClick={withdraw}>Withdraw</button>
            <button onClick={refund}>Refund</button>
          </div>
        </div>
      )}

      {status && (<p style={{ marginTop: 12 }}><i>Status: {status}</i></p>)}
    </div>
  );
}