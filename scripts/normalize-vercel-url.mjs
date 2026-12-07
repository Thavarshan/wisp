import process from 'node:process';
import console from 'node:console';
import { URL } from 'node:url';

const deployment = JSON.parse(process.argv[2] ?? '{}');
const value = deployment.url;
if (typeof value !== 'string') {
  throw new Error('Vercel did not return a deployment URL.');
}

const url =
  value.startsWith('http://') || value.startsWith('https://')
    ? value
    : `https://${value}`;
console.log(new URL(url).toString());
