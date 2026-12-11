import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { badRequest } from '../../shared/errors';
import { auth, requireOwner } from '../auth/auth.middleware';
import type { PolicyService } from './policy.service';

const TypedBody = z.object({ title: z.string().trim().min(2).max(160), text: z.string().min(20).max(60_000) });
const UploadBody = z.object({ title: z.string().trim().min(2).max(160).optional() });
const SearchQuery = z.object({ q: z.string().min(1).max(500), k: z.coerce.number().int().min(1).max(10).default(5) });

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

export function policyRoutes(service: PolicyService) {
  const r = Router();

  r.get('/policies', requireOwner, async (req, res) => {
    res.json({ policies: await service.list(auth(req).businessId) });
  });

  r.post('/policies', requireOwner, async (req, res) => {
    const { title, text } = TypedBody.parse(req.body);
    res.status(201).json({ policy: await service.addTyped(auth(req).businessId, title, text) });
  });

  r.post('/policies/upload', requireOwner, upload.single('file'), async (req, res) => {
    if (!req.file) throw badRequest('Attach a PDF or TXT file as "file"');
    const { title } = UploadBody.parse(req.body ?? {});
    const policy = await service.addUpload(auth(req).businessId, title || req.file.originalname.replace(/\.[^.]+$/, ''), req.file);
    res.status(201).json({ policy });
  });

  r.delete('/policies/:id', requireOwner, async (req, res) => {
    await service.delete(auth(req).businessId, String(req.params.id));
    res.status(204).end();
  });

  // Handy for checking RAG quality from the owner UI / curl.
  r.get('/policies/search', requireOwner, async (req, res) => {
    const { q, k } = SearchQuery.parse(req.query);
    res.json({ chunks: await service.search(auth(req).businessId, q, k) });
  });

  return r;
}
