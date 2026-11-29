import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
import directory from '../../data/glossary/index.json';
import type { GlossaryEntry, GlossaryTerm } from './types';

const loaded = new Map<string, GlossaryEntry>();
const pending = new Map<string, Promise<GlossaryEntry>>();
let firstRange: Promise<Uint8Array> | undefined;
let wholeFile: Uint8Array | undefined;

async function requestRange(uri: string, term: GlossaryTerm): Promise<Uint8Array> {
    const end = term.offset + term.length;
    const response = await fetch(uri, { headers: { Range: `bytes=${term.offset}-${end - 1}` } });
    if (!response.ok) throw new Error(`读取词典失败（${response.status}）`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (response.status === 206 && bytes.length === term.length) return bytes;
    // 静态服务器可能忽略 Range。保留完整字节，下次点击仍只解析一个词条。
    if (response.status === 200 && bytes.length === directory.byteLength) {
        wholeFile = bytes;
        return bytes.subarray(term.offset, end);
    }
    throw new Error('词典正文与索引长度不符');
}

async function readRemote(uri: string, term: GlossaryTerm): Promise<Uint8Array> {
    if (!firstRange) {
        firstRange = requestRange(uri, term).catch((error) => {
            firstRange = undefined;
            throw error;
        });
        return firstRange;
    }
    await firstRange;
    return wholeFile ? wholeFile.subarray(term.offset, term.offset + term.length) : requestRange(uri, term);
}

async function readBytes(term: GlossaryTerm): Promise<Uint8Array> {
    const asset = Asset.fromModule(require('../../data/glossary/entries.book'));
    if (Platform.OS === 'web' || (__DEV__ && !asset.localUri && /^https?:/.test(asset.uri))) {
        return readRemote(asset.uri, term);
    }
    await asset.downloadAsync();
    const { File, FileMode } = await import('expo-file-system');
    const handle = new File(asset.localUri ?? asset.uri).open(FileMode.ReadOnly);
    try {
        handle.offset = term.offset;
        const bytes = new Uint8Array(term.length);
        let read = 0;
        while (read < bytes.length) {
            const chunk = await handle.readBytes(bytes.length - read);
            if (!chunk.length) throw new Error('词典正文缺少数据');
            bytes.set(chunk, read);
            read += chunk.length;
        }
        return bytes;
    } finally {
        handle.close();
    }
}

export function getCachedGlossaryEntry(id: string): GlossaryEntry | undefined {
    return loaded.get(id);
}

export function loadGlossaryEntry(term: GlossaryTerm): Promise<GlossaryEntry> {
    const cached = loaded.get(term.id);
    if (cached) return Promise.resolve(cached);
    const existing = pending.get(term.id);
    if (existing) return existing;
    const request = readBytes(term).then((bytes) => {
        const text = typeof TextDecoder === 'function'
            ? new TextDecoder().decode(bytes)
            : decodeURIComponent(Array.from(bytes, (byte) => '%' + byte.toString(16).padStart(2, '0')).join(''));
        const entry: GlossaryEntry = JSON.parse(text);
        if (entry?.id !== term.id || entry.category !== term.category || entry.title !== term.title
            || typeof entry.summary !== 'string' || !Array.isArray(entry.blocks)
            || !Array.isArray(entry.citations) || !Array.isArray(entry.bookLinks)) {
            throw new Error('词条与索引不符');
        }
        loaded.set(term.id, entry);
        return entry;
    }).catch((error) => {
        firstRange = undefined;
        wholeFile = undefined;
        throw error;
    }).finally(() => pending.delete(term.id));
    pending.set(term.id, request);
    return request;
}
