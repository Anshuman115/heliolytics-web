import { describe, expect, it } from 'vitest';
import { parseAddress } from './address';

describe('parseAddress', () => {
  it.each([
    ['https://health.example.com', 'https://health.example.com'],
    ['  https://health.example.com/  ', 'https://health.example.com'],
    ['HTTPS://Health.Example.com:443/api?x=1#y', 'https://health.example.com'],
    ['https://health.example.com:8443/path', 'https://health.example.com:8443'],
    ['https://user:secret@health.example.com', 'https://health.example.com'],
  ])('reads %j as the origin %j', (typed, url) => {
    expect(parseAddress(typed)).toEqual({ url });
  });

  it.each([
    ['', 'Enter your server URL.'],
    ['   ', 'Enter your server URL.'],
    ['http://health.example.com', 'Use an address that starts with https://.'],
    ['health.example.com', 'Use an address that starts with https://.'],
    ['https://', 'This address is not valid.'],
    ['https://health example.com', 'This address is not valid.'],
    ['https://health.example.com:99999', 'This address is not valid.'],
  ])('refuses %j', (typed, problem) => {
    expect(parseAddress(typed)).toEqual({ problem });
  });
});
