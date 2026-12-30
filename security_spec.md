# Especificação de Segurança — Real Football Career (Firestore)

## 1. Invariantes de Dados

1. Nenhum documento em `/users/{userId}` pode ser lido ou alterado por outro utilizador autenticado ou anónimo.
2. Cada carreira em `/users/{userId}/careers/{careerId}` pertence exclusivamente ao `ownerId == userId == request.auth.uid`, com `email_verified == true`.
3. Os subdocumentos em `/users/{userId}/careers/{careerId}/worldData/{chunkId}` só aceitam `chunkId` igual a `clubs` ou `fixtures`, e validam que o documento pai da carreira existe e pertence ao mesmo `ownerId`.
4. `ownerId` e `createdAt` são imutáveis após criação; `createdAt` e `updatedAt` têm de coincidir com `request.time`.
5. Todos os IDs seguem `^[a-zA-Z0-9_\-]+$` com limite `<= 128` caracteres.
6. Não existem campos fantasma (rejeitados por `hasOnly`) nem arrays ilimitados.

## 2. "Dirty Dozen" Payloads de Teste

1. **Identity Spoof (Profile)**: `POST /users/uidA` com `ownerId: "uidB"` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Utilizador com `email_verified: false` a gravar `/users/uidA` -> `PERMISSION_DENIED`.
3. **PII Leak Read**: `uidB` a ler `/users/uidA` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `POST /users/uidA/careers/main` com campo extra `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: `create` com `createdAt` diferente de `request.time` -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Documento criado com `careerId` de 200 caracteres ou com `$` -> `PERMISSION_DENIED`.
7. **Immutable Owner Swap**: `update` em `/users/uidA/careers/main` a alterar `ownerId` -> `PERMISSION_DENIED`.
8. **Out-of-Bounds Overall**: `overall: 999` ou `overall: -5` -> `PERMISSION_DENIED`.
9. **Invalid Position Enum**: `position: "SUPER_STRIKER"` -> `PERMISSION_DENIED`.
10. **Unbounded Array**: `news` com 100 itens (> 60) ou `clubs` com > 40 itens -> `PERMISSION_DENIED`.
11. **Orphan WorldData Chunk**: Criar `worldData/clubs` sem carreira pai existente -> `PERMISSION_DENIED`.
12. **Blanket List Query**: `uidB` a executar `list` em `/users/uidA/careers` -> `PERMISSION_DENIED`.
