// 自动生成，勿手改：来源 https://github.com/RitOnchain/awesome-free-ai-apis
// be44c5d654178be46d5e28854ef7d224fa5e30d1 · data/models.json + data/providers.json
// 仅收录有 HTTPS 端点和明确模型 ID 的 OpenAI 兼容服务。额度类型来自仓库，未逐项实测。

export interface FreeApiModelOption {
  provider: string
  name: string
  baseUrl: string
  keyUrl: string
  modelId: string
  tier: 'permanent' | 'renewable' | 'trial'
  modelName: string
  type: string
}

export interface FreeApiModel {
  family: string
  name: string
  type: string
  vision: boolean
  options: FreeApiModelOption[]
}

export const FREE_API_MODELS: FreeApiModel[] = [
  {
    "family": "glm-5.3-flash",
    "name": "GLM-5.3 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "z-ai/glm-5.3-flash",
        "tier": "permanent",
        "modelName": "GLM-5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "pollinations-ai",
        "name": "Pollinations.ai",
        "baseUrl": "https://gen.pollinations.ai/v1",
        "keyUrl": "https://pollinations.ai",
        "modelId": "z-ai/glm-5.3-flash",
        "tier": "permanent",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "GLM-5.3-Flash",
        "tier": "renewable",
        "modelName": "GLM-5.3-Flash",
        "type": "chat"
      },
      {
        "provider": "axforge",
        "name": "AxForge",
        "baseUrl": "https://api.axforge.ai/v1",
        "keyUrl": "https://axforge.ai/",
        "modelId": "glm-5.3-flash",
        "tier": "renewable",
        "modelName": "GLM-5.3-Flash",
        "type": "chat"
      },
      {
        "provider": "gonka-broker",
        "name": "Gonka Broker",
        "baseUrl": "https://proxy.gonkabroker.com/v1",
        "keyUrl": "https://gonkabroker.com",
        "modelId": "zai-org/GLM-5.3-Flash",
        "tier": "renewable",
        "modelName": "GLM-5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "moark",
        "name": "Moark (Gitee AI)",
        "baseUrl": "https://api.moark.com/v1",
        "keyUrl": "https://moark.com/docs/FAQ",
        "modelId": "GLM-5.3-Flash",
        "tier": "renewable",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "orcarouter",
        "name": "OrcaRouter",
        "baseUrl": "https://api.orcarouter.ai/v1",
        "keyUrl": "https://www.orcarouter.ai/",
        "modelId": "z-ai/glm-5.3-flash-free",
        "tier": "renewable",
        "modelName": "GLM 5.3 Flash (Free)",
        "type": "chat"
      },
      {
        "provider": "runcrate",
        "name": "Runcrate (free inference)",
        "baseUrl": "https://api.runcrate.ai/v1",
        "keyUrl": "https://www.runcrate.ai/inference/free",
        "modelId": "zai-org/GLM-5.3-Flash",
        "tier": "renewable",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "sail-research",
        "name": "Sail Research",
        "baseUrl": "https://api.sailresearch.com/v1",
        "keyUrl": "https://docs.sailresearch.com/pricing",
        "modelId": "zai-org/GLM-5.3-Flash",
        "tier": "renewable",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "zai-org/GLM-5.3-Flash",
        "tier": "trial",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "dahl-inference",
        "name": "Dahl Inference",
        "baseUrl": "https://inference.dahl.global/v1",
        "keyUrl": "https://inference.dahl.global/",
        "modelId": "zai-org/GLM-5.3-Flash",
        "tier": "trial",
        "modelName": "GLM-5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/glm-5p3-flash",
        "tier": "trial",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "friendli-ai",
        "name": "Friendli AI",
        "baseUrl": "https://inference.friendli.ai/v1",
        "keyUrl": "https://friendli.ai/",
        "modelId": "zai-org/GLM-5.3-Flash",
        "tier": "trial",
        "modelName": "GLM 5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "hyperbolic",
        "name": "Hyperbolic",
        "baseUrl": "https://api.hyperbolic.ai/inference/v1",
        "keyUrl": "https://app.hyperbolic.xyz/",
        "modelId": "glm-5.3-flash",
        "tier": "trial",
        "modelName": "GLM-5.3 Flash",
        "type": "chat"
      },
      {
        "provider": "munito",
        "name": "Munito AI",
        "baseUrl": "https://api.munito.ai/inference/v1",
        "keyUrl": "https://console.munito.ai/",
        "modelId": "zai-org/glm-5.3-flash",
        "tier": "renewable",
        "modelName": "GLM-5.3-Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4.1-flash",
    "name": "DeepSeek V4.1 Flash (1017)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "deepseek-ai/DeepSeek-V4.1-Flash-1017",
        "tier": "permanent",
        "modelName": "DeepSeek V4.1 Flash (1017)",
        "type": "chat"
      },
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "DeepSeek-V4.1-Flash",
        "tier": "renewable",
        "modelName": "DeepSeek-V4.1-Flash",
        "type": "chat"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "evren/deepseek-v4.1-flash-tr",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "orcarouter",
        "name": "OrcaRouter",
        "baseUrl": "https://api.orcarouter.ai/v1",
        "keyUrl": "https://www.orcarouter.ai/",
        "modelId": "deepseek/deepseek-v4.1-flash-free",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash (Free)",
        "type": "chat"
      },
      {
        "provider": "runcrate",
        "name": "Runcrate (free inference)",
        "baseUrl": "https://api.runcrate.ai/v1",
        "keyUrl": "https://www.runcrate.ai/inference/free",
        "modelId": "deepseek-ai/DeepSeek-V4.1-Flash",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "token-harbor",
        "name": "Token Harbor",
        "baseUrl": "https://tokenharbor.ai/v1",
        "keyUrl": "https://tokenharbor.ai",
        "modelId": "deepseek-v4.1-flash:free",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "zro",
        "name": "Zro (MoonMath)",
        "baseUrl": "https://zro.moonmath.ai/v1",
        "keyUrl": "https://zro.moonmath.ai",
        "modelId": "deepseek-v4.1-flash",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "deepseek-ai/DeepSeek-V4.1-Flash",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "deepseek/deepseek-v4.1-flash-uncensored",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash (Uncensored)",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/deepseek-v4p1-flash",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "hyperbolic",
        "name": "Hyperbolic",
        "baseUrl": "https://api.hyperbolic.ai/inference/v1",
        "keyUrl": "https://app.hyperbolic.xyz/",
        "modelId": "deepseek-v4.1-flash",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "deepseek-v4.1-flash-1017",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash (1017)",
        "type": "chat"
      },
      {
        "provider": "logfare",
        "name": "Logfare",
        "baseUrl": "https://logfare.ai/v1",
        "keyUrl": "https://logfare.ai/register",
        "modelId": "deepseek-v4.1-flash",
        "tier": "permanent",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "deepseek-ai/DeepSeek-V4.1-Flash",
        "tier": "permanent",
        "modelName": "DeepSeek V4.1 Flash",
        "type": "chat"
      },
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "deepseek/deepseek-v4.1-flash-uncensored-fast",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash (Uncensored Fast)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.8-27b",
    "name": "Qwen3.8 27B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "groq",
        "name": "Groq",
        "baseUrl": "https://api.groq.com/openai/v1",
        "keyUrl": "https://console.groq.com/",
        "modelId": "qwen/qwen3.8-27b",
        "tier": "permanent",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Qwen/Qwen3.8-27B",
        "tier": "permanent",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen3.8-27B",
        "tier": "permanent",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "Qwen3.8-27B",
        "tier": "renewable",
        "modelName": "Qwen3.8-27B",
        "type": "chat"
      },
      {
        "provider": "axforge",
        "name": "AxForge",
        "baseUrl": "https://api.axforge.ai/v1",
        "keyUrl": "https://axforge.ai/",
        "modelId": "qwen3.8-27b",
        "tier": "renewable",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "qwen/qwen3.8-27b-free",
        "tier": "renewable",
        "modelName": "Qwen3.8 27B (free)",
        "type": "chat"
      },
      {
        "provider": "moark",
        "name": "Moark (Gitee AI)",
        "baseUrl": "https://api.moark.com/v1",
        "keyUrl": "https://moark.com/docs/FAQ",
        "modelId": "qwen3.8-27b",
        "tier": "renewable",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "hyperbolic",
        "name": "Hyperbolic",
        "baseUrl": "https://api.hyperbolic.ai/inference/v1",
        "keyUrl": "https://app.hyperbolic.xyz/",
        "modelId": "qwen3.8-27b",
        "tier": "trial",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "novita-ai",
        "name": "Novita AI",
        "baseUrl": "https://api.novita.ai/v3/openai",
        "keyUrl": "https://novita.ai/",
        "modelId": "qwen/qwen3.8-27b",
        "tier": "trial",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "regolo-ai",
        "name": "Regolo.ai",
        "baseUrl": "https://api.regolo.ai/v1",
        "keyUrl": "https://regolo.ai",
        "modelId": "qwen3.8-27b",
        "tier": "trial",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "qwen3.8-27b",
        "tier": "trial",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "vlm-run-gateway",
        "name": "VLM Run Gateway",
        "baseUrl": "https://gateway.vlm.run/v1/openai",
        "keyUrl": "https://docs.vlm.run/gateway/rate-limits",
        "modelId": "qwen/qwen3.8-27b",
        "tier": "trial",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "munito",
        "name": "Munito AI",
        "baseUrl": "https://api.munito.ai/inference/v1",
        "keyUrl": "https://console.munito.ai/",
        "modelId": "qwen/qwen3.8-27b",
        "tier": "renewable",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/qwen/qwen3.8-27b",
        "tier": "permanent",
        "modelName": "Qwen3.8 27B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-4-31b",
    "name": "Gemma 4 31B IT",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemma-4-31b-it",
        "tier": "permanent",
        "modelName": "Gemma 4 31B IT",
        "type": "chat"
      },
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "google/gemma-4-31b-it",
        "tier": "permanent",
        "modelName": "Gemma 4 31B IT",
        "type": "chat"
      },
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "gemma-4-31b-it-free",
        "tier": "renewable",
        "modelName": "Gemma 4 31B IT (free)",
        "type": "chat"
      },
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "Gemma-4-31B-IT",
        "tier": "renewable",
        "modelName": "Gemma-4-31B-IT",
        "type": "chat"
      },
      {
        "provider": "inferbase",
        "name": "Inferbase",
        "baseUrl": "https://api.inferbase.ai/v1",
        "keyUrl": "https://inferbase.ai",
        "modelId": "google-gemma-4-31b-it",
        "tier": "renewable",
        "modelName": "Gemma 4 31B IT",
        "type": "chat"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "evren/gemma-4-31b",
        "tier": "renewable",
        "modelName": "Gemma 4 31B",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "google/gemma-4-31b-it:free",
        "tier": "renewable",
        "modelName": "Gemma 4 31B IT",
        "type": "chat"
      },
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "google/gemma-4-31b-it",
        "tier": "renewable",
        "modelName": "Gemma 4 31B IT",
        "type": "chat"
      },
      {
        "provider": "sail-research",
        "name": "Sail Research",
        "baseUrl": "https://api.sailresearch.com/v1",
        "keyUrl": "https://docs.sailresearch.com/pricing",
        "modelId": "google/gemma-4-31B-it",
        "tier": "renewable",
        "modelName": "Gemma 4 31B IT",
        "type": "chat"
      },
      {
        "provider": "friendli-ai",
        "name": "Friendli AI",
        "baseUrl": "https://inference.friendli.ai/v1",
        "keyUrl": "https://friendli.ai/",
        "modelId": "google/gemma-4-31B-it",
        "tier": "trial",
        "modelName": "Gemma 4 31B",
        "type": "chat"
      },
      {
        "provider": "regolo-ai",
        "name": "Regolo.ai",
        "baseUrl": "https://api.regolo.ai/v1",
        "keyUrl": "https://regolo.ai",
        "modelId": "gemma4-31b",
        "tier": "trial",
        "modelName": "Gemma 4 31B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gpt-oss-120b",
    "name": "GPT-OSS 120B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "groq",
        "name": "Groq",
        "baseUrl": "https://api.groq.com/openai/v1",
        "keyUrl": "https://console.groq.com/",
        "modelId": "openai/gpt-oss-120b",
        "tier": "permanent",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "nlp-cloud",
        "name": "NLP Cloud",
        "baseUrl": "https://api.nlpcloud.io/v1",
        "keyUrl": "https://nlpcloud.com/",
        "modelId": "gpt-oss-120b",
        "tier": "permanent",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "gpt-oss-120b",
        "tier": "permanent",
        "modelName": "GPT OSS 120B",
        "type": "chat"
      },
      {
        "provider": "inferbase",
        "name": "Inferbase",
        "baseUrl": "https://api.inferbase.ai/v1",
        "keyUrl": "https://inferbase.ai",
        "modelId": "openai-gpt-oss-120b",
        "tier": "renewable",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "runcrate",
        "name": "Runcrate (free inference)",
        "baseUrl": "https://api.runcrate.ai/v1",
        "keyUrl": "https://www.runcrate.ai/inference/free",
        "modelId": "openai/gpt-oss-120b",
        "tier": "renewable",
        "modelName": "gpt-oss 120B",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "openai/gpt-oss-120b",
        "tier": "renewable",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "openai/gpt-oss-120b",
        "tier": "trial",
        "modelName": "GPT OSS 120B",
        "type": "chat"
      },
      {
        "provider": "cerebras",
        "name": "Cerebras",
        "baseUrl": "https://api.cerebras.ai/v1",
        "keyUrl": "https://cerebras.ai/inference",
        "modelId": "gpt-oss-120b",
        "tier": "trial",
        "modelName": "GPT OSS 120B",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/gpt-oss-120b",
        "tier": "trial",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "regolo-ai",
        "name": "Regolo.ai",
        "baseUrl": "https://api.regolo.ai/v1",
        "keyUrl": "https://regolo.ai",
        "modelId": "gpt-oss-120b",
        "tier": "trial",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "gpt-oss-120b",
        "tier": "trial",
        "modelName": "GPT-OSS 120B",
        "type": "chat"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/openai/gpt-oss-120b",
        "tier": "permanent",
        "modelName": "GPT OSS 120B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-4.7-flash",
    "name": "GLM-4.7 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "ZhipuAI/GLM-4.7-Flash",
        "tier": "permanent",
        "modelName": "GLM-4.7 Flash",
        "type": "chat"
      },
      {
        "provider": "z-ai",
        "name": "Z.AI (GLM)",
        "baseUrl": "https://api.z.ai/api/paas/v4",
        "keyUrl": "https://z.ai/",
        "modelId": "glm-4.7-flash",
        "tier": "permanent",
        "modelName": "GLM-4.7-Flash",
        "type": "chat"
      },
      {
        "provider": "zhipu-bigmodel",
        "name": "Zhipu BigModel (China)",
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "keyUrl": "https://docs.bigmodel.cn/cn/guide/start/model-overview",
        "modelId": "glm-4.7-flash",
        "tier": "permanent",
        "modelName": "GLM-4.7-Flash",
        "type": "chat"
      },
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "glm-4.7-flash-free",
        "tier": "renewable",
        "modelName": "GLM 4.7 Flash (free)",
        "type": "chat"
      },
      {
        "provider": "kiosapi-id",
        "name": "Kiosapi.id",
        "baseUrl": "https://api.kiosapi.id/v1",
        "keyUrl": "https://kiosapi.id/pricing",
        "modelId": "zai/glm-4.7-flash",
        "tier": "renewable",
        "modelName": "GLM 4.7 Flash",
        "type": "chat"
      },
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "zai-org/GLM-4.7-Flash",
        "tier": "renewable",
        "modelName": "GLM 4.7 Flash (needs $1 top-up per third-party list)",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "zai/glm-4.7-flash",
        "tier": "renewable",
        "modelName": "GLM-4.7 Flash",
        "type": "chat"
      },
      {
        "provider": "novai",
        "name": "NovAI",
        "baseUrl": "https://aiapi-pro.com/v1",
        "keyUrl": "https://aiapi-pro.com/register",
        "modelId": "glm-4.7-flash",
        "tier": "permanent",
        "modelName": "GLM-4.7-Flash",
        "type": "chat"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/zai-org/glm-4.7-flash",
        "tier": "permanent",
        "modelName": "GLM 4.7 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.3",
    "name": "GLM-5.3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "evren/glm-5.3-fp8",
        "tier": "renewable",
        "modelName": "GLM-5.3",
        "type": "chat"
      },
      {
        "provider": "runcrate",
        "name": "Runcrate (free inference)",
        "baseUrl": "https://api.runcrate.ai/v1",
        "keyUrl": "https://www.runcrate.ai/inference/free",
        "modelId": "zai-org/GLM-5.3",
        "tier": "renewable",
        "modelName": "GLM 5.3",
        "type": "chat"
      },
      {
        "provider": "sail-research",
        "name": "Sail Research",
        "baseUrl": "https://api.sailresearch.com/v1",
        "keyUrl": "https://docs.sailresearch.com/pricing",
        "modelId": "zai-org/GLM-5.3",
        "tier": "renewable",
        "modelName": "GLM 5.3",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "zai-org/GLM-5.3",
        "tier": "trial",
        "modelName": "GLM 5.3",
        "type": "chat"
      },
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "zai-org/glm-5.3-uncensored",
        "tier": "trial",
        "modelName": "GLM-5.3 (Uncensored)",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/glm-5p3",
        "tier": "trial",
        "modelName": "GLM 5.3",
        "type": "chat"
      },
      {
        "provider": "novita-ai",
        "name": "Novita AI",
        "baseUrl": "https://api.novita.ai/v3/openai",
        "keyUrl": "https://novita.ai/",
        "modelId": "zai-org/glm-5.3",
        "tier": "trial",
        "modelName": "GLM 5.3",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "glm-5.3",
        "tier": "trial",
        "modelName": "GLM 5.3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4-flash",
    "name": "DeepSeek V4 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "freeinference",
        "name": "FreeInference",
        "baseUrl": "https://freeinference.org/v1",
        "keyUrl": "https://freeinference.org",
        "modelId": "deepseek-v4-flash",
        "tier": "permanent",
        "modelName": "DeepSeek V4 Flash",
        "type": "chat"
      },
      {
        "provider": "pollinations-ai",
        "name": "Pollinations.ai",
        "baseUrl": "https://gen.pollinations.ai/v1",
        "keyUrl": "https://pollinations.ai",
        "modelId": "deepseek/deepseek-v4-flash",
        "tier": "permanent",
        "modelName": "DeepSeek V4 Flash",
        "type": "chat"
      },
      {
        "provider": "inferbase",
        "name": "Inferbase",
        "baseUrl": "https://api.inferbase.ai/v1",
        "keyUrl": "https://inferbase.ai",
        "modelId": "deepseek-v4-flash",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Flash",
        "type": "chat"
      },
      {
        "provider": "orcarouter",
        "name": "OrcaRouter",
        "baseUrl": "https://api.orcarouter.ai/v1",
        "keyUrl": "https://www.orcarouter.ai/",
        "modelId": "deepseek/deepseek-v4-flash-free",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Flash (Free)",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "deepseek-v4-flash-0731",
        "tier": "trial",
        "modelName": "DeepSeek V4 Flash (0731)",
        "type": "chat"
      },
      {
        "provider": "munito",
        "name": "Munito AI",
        "baseUrl": "https://api.munito.ai/inference/v1",
        "keyUrl": "https://console.munito.ai/",
        "modelId": "deepseek-ai/deepseek-v4-flash",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4-flash-0731",
    "name": "DeepSeek V4 Flash 0731",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "deepseek-ai/DeepSeek-V4-Flash-0731",
        "tier": "permanent",
        "modelName": "DeepSeek V4 Flash 0731",
        "type": "chat"
      },
      {
        "provider": "bazaarlink",
        "name": "BazaarLink",
        "baseUrl": "https://api.bazaarlink.ai/v1",
        "keyUrl": "https://bazaarlink.ai/free",
        "modelId": "deepseek/deepseek-v4-flash-0731free:free",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Flash 0731 (free)",
        "type": "chat"
      },
      {
        "provider": "gonka-broker",
        "name": "Gonka Broker",
        "baseUrl": "https://proxy.gonkabroker.com/v1",
        "keyUrl": "https://gonkabroker.com",
        "modelId": "deepseek-ai/DeepSeek-V4-Flash-0731",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Flash 0731",
        "type": "chat"
      },
      {
        "provider": "moark",
        "name": "Moark (Gitee AI)",
        "baseUrl": "https://api.moark.com/v1",
        "keyUrl": "https://moark.com/docs/FAQ",
        "modelId": "deepseek-v4-flash-0731",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Flash 0731",
        "type": "chat"
      },
      {
        "provider": "dahl-inference",
        "name": "Dahl Inference",
        "baseUrl": "https://inference.dahl.global/v1",
        "keyUrl": "https://inference.dahl.global/",
        "modelId": "deepseek-ai/DeepSeek-V4-Flash-0731",
        "tier": "trial",
        "modelName": "DeepSeek V4 Flash 0731",
        "type": "chat"
      },
      {
        "provider": "hyperbolic",
        "name": "Hyperbolic",
        "baseUrl": "https://api.hyperbolic.ai/inference/v1",
        "keyUrl": "https://app.hyperbolic.xyz/",
        "modelId": "deepseek-v4-flash-0731",
        "tier": "trial",
        "modelName": "DeepSeek V4 Flash 0731",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4.1-flash-1017",
    "name": "DeepSeek V4.1 Flash 1017",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "DeepSeek-V4.1-Flash-1017",
        "tier": "permanent",
        "modelName": "DeepSeek V4.1 Flash 1017",
        "type": "chat"
      },
      {
        "provider": "cheapllm",
        "name": "CheapLLM",
        "baseUrl": "https://cheapllm.shop/v1",
        "keyUrl": "https://cheapllm.shop/",
        "modelId": "deepseek-v4.1-flash-1017",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash 1017",
        "type": "chat"
      },
      {
        "provider": "sail-research",
        "name": "Sail Research",
        "baseUrl": "https://api.sailresearch.com/v1",
        "keyUrl": "https://docs.sailresearch.com/pricing",
        "modelId": "deepseek-ai/DeepSeek-V4.1-Flash-1017",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash 1017",
        "type": "chat"
      },
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "deepseek-v4.1-flash-fast",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash 1017",
        "type": "chat"
      },
      {
        "provider": "munito",
        "name": "Munito AI",
        "baseUrl": "https://api.munito.ai/inference/v1",
        "keyUrl": "https://console.munito.ai/",
        "modelId": "deepseek-ai/deepseek-v4.1-flash-1017",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash 1017",
        "type": "chat"
      },
      {
        "provider": "logfare",
        "name": "Logfare",
        "baseUrl": "https://logfare.ai/v1",
        "keyUrl": "https://logfare.ai/register",
        "modelId": "deepseek-v4.1-flash-1017",
        "tier": "permanent",
        "modelName": "DeepSeek V4.1 Flash 1017",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-4-26b",
    "name": "Gemma 4 26B A4B IT",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemma-4-26b-a4b-it",
        "tier": "permanent",
        "modelName": "Gemma 4 26B A4B IT",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "gemma-4-26b-a4b",
        "tier": "permanent",
        "modelName": "Gemma 4 26B A4B",
        "type": "chat"
      },
      {
        "provider": "kiosapi-id",
        "name": "Kiosapi.id",
        "baseUrl": "https://api.kiosapi.id/v1",
        "keyUrl": "https://kiosapi.id/pricing",
        "modelId": "google/gemma-4-26b",
        "tier": "renewable",
        "modelName": "Gemma 4 26B",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "google/gemma-4-26b-a4b-it:free",
        "tier": "renewable",
        "modelName": "Gemma 4 26B A4B IT",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "gemma-4-26b-a4b-it",
        "tier": "trial",
        "modelName": "Gemma 4 26B A4B IT",
        "type": "chat"
      },
      {
        "provider": "vlm-run-gateway",
        "name": "VLM Run Gateway",
        "baseUrl": "https://gateway.vlm.run/v1/openai",
        "keyUrl": "https://docs.vlm.run/gateway/rate-limits",
        "modelId": "google/gemma4-26b-a4b-it",
        "tier": "trial",
        "modelName": "Gemma 4 26B A4B IT",
        "type": "chat"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/google/gemma-4-26b-a4b-it",
        "tier": "permanent",
        "modelName": "Gemma 4 26B A4B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "minimax-m3.1-flash",
    "name": "MiniMax M3.1 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "minimaxai/minimax-m3.1-flash",
        "tier": "permanent",
        "modelName": "MiniMax M3.1 Flash",
        "type": "chat"
      },
      {
        "provider": "routeway",
        "name": "Routeway",
        "baseUrl": "https://api.routeway.ai/v1",
        "keyUrl": "https://routeway.ai/",
        "modelId": "minimax-m3.1-flash:free",
        "tier": "permanent",
        "modelName": "MiniMax M3.1 Flash (free)",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "minimax/minimax-m3.1-flash",
        "tier": "renewable",
        "modelName": "MiniMax M3.1 Flash",
        "type": "chat"
      },
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "minimax-m3.1-flash",
        "tier": "trial",
        "modelName": "MiniMax M3.1 Flash",
        "type": "chat"
      },
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "nvidia/minimax-m3.1-flash",
        "tier": "permanent",
        "modelName": "MiniMax M3.1 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-ultra-550b",
    "name": "Nemotron 3 Ultra 550B A55B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "nvidia/nemotron-3-ultra-550b-a55b:free",
        "tier": "permanent",
        "modelName": "Nemotron 3 Ultra 550B A55B",
        "type": "chat"
      },
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/nemotron-3-ultra-550b-a55b",
        "tier": "permanent",
        "modelName": "Nemotron 3 Ultra 550B A55B",
        "type": "chat"
      },
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "nemotron-3-ultra-550b-a55b-free",
        "tier": "renewable",
        "modelName": "Nemotron 3 Ultra 550B A55B (free)",
        "type": "chat"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "nvidia/nemotron-3-ultra-550b-a55b",
        "tier": "renewable",
        "modelName": "Nemotron 3 Ultra 550B",
        "type": "chat"
      },
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "nvidia/nemotron-3-ultra-550b",
        "tier": "permanent",
        "modelName": "Nemotron 3 Ultra 550B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kimi-k3",
    "name": "Kimi K3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "sail-research",
        "name": "Sail Research",
        "baseUrl": "https://api.sailresearch.com/v1",
        "keyUrl": "https://docs.sailresearch.com/pricing",
        "modelId": "moonshotai/Kimi-K3",
        "tier": "renewable",
        "modelName": "Kimi K3",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "moonshotai/Kimi-K3",
        "tier": "trial",
        "modelName": "Kimi K3",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/kimi-k3",
        "tier": "trial",
        "modelName": "Kimi K3",
        "type": "chat"
      },
      {
        "provider": "wallaby",
        "name": "Wallaby",
        "baseUrl": "https://api.wallabytoken.com/v1",
        "keyUrl": "https://api.wallabytoken.com/register",
        "modelId": "kimi-k3",
        "tier": "trial",
        "modelName": "Kimi K3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kimi-k3.1-pro",
    "name": "Kimi K3.1 Pro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "moonshotai/kimi-k3.1-pro",
        "tier": "permanent",
        "modelName": "Kimi K3.1 Pro",
        "type": "chat"
      },
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "moonshotai/kimi-k3.1-pro-uncensored",
        "tier": "trial",
        "modelName": "Kimi K3.1 Pro (Uncensored)",
        "type": "chat"
      },
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "kimi-k3.1-pro",
        "tier": "trial",
        "modelName": "Kimi K3.1 Pro",
        "type": "chat"
      },
      {
        "provider": "wallaby",
        "name": "Wallaby",
        "baseUrl": "https://api.wallabytoken.com/v1",
        "keyUrl": "https://api.wallabytoken.com/register",
        "modelId": "kimi-k3.1-pro",
        "tier": "trial",
        "modelName": "Kimi K3.1 Pro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "llama-3.3-70b",
    "name": "Llama 3.3 70B Instruct",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Meta-Llama-3_3-70B-Instruct",
        "tier": "permanent",
        "modelName": "Llama 3.3 70B Instruct",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "meta/llama-3.3-70b",
        "tier": "renewable",
        "modelName": "Llama 3.3 70B",
        "type": "chat"
      },
      {
        "provider": "novita-ai",
        "name": "Novita AI",
        "baseUrl": "https://api.novita.ai/v3/openai",
        "keyUrl": "https://novita.ai/",
        "modelId": "meta-llama/llama-3.3-70b-instruct",
        "tier": "trial",
        "modelName": "Llama 3.3 70B Instruct",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "llama-3.3-70b-instruct",
        "tier": "trial",
        "modelName": "Llama 3.3 70B Instruct",
        "type": "chat"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        "tier": "permanent",
        "modelName": "Llama 3.3 70B Instruct (fp8 fast)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mimo-v2.6-flash",
    "name": "MiMo-V2.6-Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "MiMo-V2.6-Flash",
        "tier": "renewable",
        "modelName": "MiMo-V2.6-Flash",
        "type": "chat"
      },
      {
        "provider": "axforge",
        "name": "AxForge",
        "baseUrl": "https://api.axforge.ai/v1",
        "keyUrl": "https://axforge.ai/",
        "modelId": "mimo-v2.6-flash",
        "tier": "renewable",
        "modelName": "MiMo-V2.6-Flash",
        "type": "chat"
      },
      {
        "provider": "token-harbor",
        "name": "Token Harbor",
        "baseUrl": "https://tokenharbor.ai/v1",
        "keyUrl": "https://tokenharbor.ai",
        "modelId": "mimo-v2.6-flash:free",
        "tier": "renewable",
        "modelName": "MiMo V2.6 Flash",
        "type": "chat"
      },
      {
        "provider": "hyperbolic",
        "name": "Hyperbolic",
        "baseUrl": "https://api.hyperbolic.ai/inference/v1",
        "keyUrl": "https://app.hyperbolic.xyz/",
        "modelId": "mimo-v2.6-flash",
        "tier": "trial",
        "modelName": "MiMo V2.6 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3.5-lightning",
    "name": "Nemotron 3.5 Lightning",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "nvidia/nemotron-3.5-lightning:free",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Lightning",
        "type": "chat"
      },
      {
        "provider": "bazaarlink",
        "name": "BazaarLink",
        "baseUrl": "https://api.bazaarlink.ai/v1",
        "keyUrl": "https://bazaarlink.ai/free",
        "modelId": "nvidia/nemotron-3.5-lightning-free:free",
        "tier": "renewable",
        "modelName": "Nemotron 3.5 Lightning (free)",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "nvidia/nemotron-3.5-lightning-free",
        "tier": "renewable",
        "modelName": "Nemotron 3.5 Lightning (free)",
        "type": "chat"
      },
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "nvidia/nemotron-3.5-lightning",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Lightning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3.5-lightning-30b",
    "name": "Nemotron 3.5 Lightning 30B A3B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/nemotron-3.5-lightning-30b-a3b",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Lightning 30B A3B",
        "type": "chat"
      },
      {
        "provider": "hanzo-ai",
        "name": "Hanzo AI",
        "baseUrl": "https://api.hanzo.ai/v1",
        "keyUrl": "https://hanzo.ai/",
        "modelId": "nvidia/nemotron-3.5-lightning-30b-a3b",
        "tier": "renewable",
        "modelName": "Nemotron 3.5 Lightning 30B",
        "type": "chat"
      },
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "nvidia/nemotron-3.5-lightning-30b-a3b",
        "tier": "renewable",
        "modelName": "Nemotron 3.5 Lightning 30B A3B",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/nemotron-lightning-3p5-30b-a3b",
        "tier": "trial",
        "modelName": "Nemotron 3.5 Lightning 30B A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3.5-super-vl",
    "name": "Nemotron 3.5 Super VL",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "nvidia/nemotron-3.5-super-vl:free",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Super VL",
        "type": "chat"
      },
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/nemotron-3.5-super-vl-120b-a12b",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Super VL",
        "type": "chat"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "nvidia/nemotron-3.5-super-vl-free",
        "tier": "renewable",
        "modelName": "Nemotron 3.5 Super VL (free)",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "nvidia/nemotron-3.5-super-vl:free",
        "tier": "renewable",
        "modelName": "Nemotron 3.5 Super VL",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.8-flash-next",
    "name": "Qwen3.8 Flash Next",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Qwen/Qwen3.8-Flash-Next",
        "tier": "permanent",
        "modelName": "Qwen3.8 Flash Next",
        "type": "chat"
      },
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "Qwen3.8-Flash-Next",
        "tier": "renewable",
        "modelName": "Qwen3.8-Flash-Next",
        "type": "chat"
      },
      {
        "provider": "axforge",
        "name": "AxForge",
        "baseUrl": "https://api.axforge.ai/v1",
        "keyUrl": "https://axforge.ai/",
        "modelId": "qwen3.8-flash-next",
        "tier": "renewable",
        "modelName": "Qwen3.8 Flash Next",
        "type": "chat"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "evren/qwen3.8-flash-next",
        "tier": "renewable",
        "modelName": "Qwen3.8 Flash Next",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4-pro-0813",
    "name": "DeepSeek V4 Pro 0813",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "deepseek-ai/DeepSeek-V4-Pro-0813",
        "tier": "permanent",
        "modelName": "DeepSeek V4 Pro 0813",
        "type": "chat"
      },
      {
        "provider": "sail-research",
        "name": "Sail Research",
        "baseUrl": "https://api.sailresearch.com/v1",
        "keyUrl": "https://docs.sailresearch.com/pricing",
        "modelId": "deepseek-ai/DeepSeek-V4-Pro-0813",
        "tier": "renewable",
        "modelName": "DeepSeek V4 Pro 0813",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "deepseek-ai/DeepSeek-V4-Pro-0813",
        "tier": "trial",
        "modelName": "DeepSeek V4 Pro 0813",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-4.6v-flash",
    "name": "GLM-4.6V-Flash (vision)",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "z-ai",
        "name": "Z.AI (GLM)",
        "baseUrl": "https://api.z.ai/api/paas/v4",
        "keyUrl": "https://z.ai/",
        "modelId": "glm-4.6v-flash",
        "tier": "permanent",
        "modelName": "GLM-4.6V-Flash (vision)",
        "type": "chat"
      },
      {
        "provider": "zhipu-bigmodel",
        "name": "Zhipu BigModel (China)",
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "keyUrl": "https://docs.bigmodel.cn/cn/guide/start/model-overview",
        "modelId": "glm-4.6v-flash",
        "tier": "permanent",
        "modelName": "GLM-4.6V-Flash (vision)",
        "type": "chat"
      },
      {
        "provider": "novai",
        "name": "NovAI",
        "baseUrl": "https://aiapi-pro.com/v1",
        "keyUrl": "https://aiapi-pro.com/register",
        "modelId": "glm-4.6v-flash",
        "tier": "permanent",
        "modelName": "GLM-4.6V-Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glyph-cluster",
    "name": "Glyph Cluster (stealth)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "stealth/glyph-cluster",
        "tier": "permanent",
        "modelName": "Glyph Cluster (stealth)",
        "type": "chat"
      },
      {
        "provider": "bazaarlink",
        "name": "BazaarLink",
        "baseUrl": "https://api.bazaarlink.ai/v1",
        "keyUrl": "https://bazaarlink.ai/free",
        "modelId": "stealth/glyph-cluster:free",
        "tier": "renewable",
        "modelName": "Glyph Cluster (stealth)",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "stealth/glyph-cluster",
        "tier": "renewable",
        "modelName": "Glyph Cluster",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gpt-oss-20b",
    "name": "GPT-OSS 20B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "groq",
        "name": "Groq",
        "baseUrl": "https://api.groq.com/openai/v1",
        "keyUrl": "https://console.groq.com/",
        "modelId": "openai/gpt-oss-20b",
        "tier": "permanent",
        "modelName": "GPT-OSS 20B",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "gpt-oss-20b",
        "tier": "permanent",
        "modelName": "GPT OSS 20B",
        "type": "chat"
      },
      {
        "provider": "pollinations-ai",
        "name": "Pollinations.ai",
        "baseUrl": "https://gen.pollinations.ai/v1",
        "keyUrl": "https://pollinations.ai",
        "modelId": "openai/gpt-oss-20b",
        "tier": "permanent",
        "modelName": "GPT-OSS 20B",
        "type": "chat"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/openai/gpt-oss-20b",
        "tier": "permanent",
        "modelName": "GPT OSS 20B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "laguna-xs-2.1",
    "name": "Laguna XS 2.1",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "poolside/laguna-xs-2.1",
        "tier": "permanent",
        "modelName": "Laguna XS 2.1",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "laguna-xs-2.1",
        "tier": "permanent",
        "modelName": "Laguna XS 2.1",
        "type": "chat"
      },
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "poolside/laguna-xs-2.1",
        "tier": "permanent",
        "modelName": "Laguna XS 2.1",
        "type": "chat"
      }
    ]
  },
  {
    "family": "minimax-m3",
    "name": "MiniMax M3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llm-kiwi",
        "name": "LLM.kiwi",
        "baseUrl": "https://api.llm.kiwi/v1",
        "keyUrl": "https://llm.kiwi/pricing",
        "modelId": "minimax-m3",
        "tier": "permanent",
        "modelName": "MiniMax M3",
        "type": "chat"
      },
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "MiniMax/MiniMax-M3",
        "tier": "permanent",
        "modelName": "MiniMax M3",
        "type": "chat"
      },
      {
        "provider": "fireworks-ai",
        "name": "Fireworks AI",
        "baseUrl": "https://api.fireworks.ai/inference/v1",
        "keyUrl": "https://fireworks.ai/",
        "modelId": "accounts/fireworks/models/minimax-m3",
        "tier": "trial",
        "modelName": "MiniMax M3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-small-3.2-24b",
    "name": "Mistral Small 3.2 24B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Mistral-Small-3.2-24B-Instruct-2506",
        "tier": "permanent",
        "modelName": "Mistral Small 3.2 24B",
        "type": "chat"
      },
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "mistralai/Mistral-Small-3.2-24B-Instruct-2506",
        "tier": "renewable",
        "modelName": "Mistral Small 3.2 24B",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "mistral-small-3.2-24b-instruct-2506",
        "tier": "trial",
        "modelName": "Mistral Small 3.2 24B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-ultra",
    "name": "Nemotron 3 Ultra",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llm-kiwi",
        "name": "LLM.kiwi",
        "baseUrl": "https://api.llm.kiwi/v1",
        "keyUrl": "https://llm.kiwi/pricing",
        "modelId": "nemotron-3-ultra",
        "tier": "permanent",
        "modelName": "Nemotron 3 Ultra",
        "type": "chat"
      },
      {
        "provider": "hanzo-ai",
        "name": "Hanzo AI",
        "baseUrl": "https://api.hanzo.ai/v1",
        "keyUrl": "https://hanzo.ai/",
        "modelId": "nvidia/nemotron-3-ultra-550b-a55b",
        "tier": "renewable",
        "modelName": "Nemotron 3 Ultra",
        "type": "chat"
      },
      {
        "provider": "baseten",
        "name": "Baseten",
        "baseUrl": "https://inference.baseten.co/v1",
        "keyUrl": "https://www.baseten.co/",
        "modelId": "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B",
        "tier": "trial",
        "modelName": "Nemotron 3 Ultra",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-397b",
    "name": "Qwen3.5 397B A17B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Qwen/Qwen3.5-397B-A17B",
        "tier": "permanent",
        "modelName": "Qwen3.5 397B A17B",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen3.5-397B-A17B",
        "tier": "permanent",
        "modelName": "Qwen3.5 397B A17B",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "qwen3.5-397b-a17b",
        "tier": "trial",
        "modelName": "Qwen3.5 397B A17B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.6-35b",
    "name": "Qwen3.6 35B A3B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "freeinference",
        "name": "FreeInference",
        "baseUrl": "https://freeinference.org/v1",
        "keyUrl": "https://freeinference.org",
        "modelId": "qwen3.6-35b",
        "tier": "permanent",
        "modelName": "Qwen3.6 35B A3B",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "qwen3.6-35b-a3b",
        "tier": "permanent",
        "modelName": "Qwen3.6 35B A3B",
        "type": "chat"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "qwen3.6-35b-a3b",
        "tier": "trial",
        "modelName": "Qwen3.6 35B A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "recursive-flint-v1.0",
    "name": "Recursive Flint v1.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "recursive/flint-v1.0:free",
        "tier": "permanent",
        "modelName": "Recursive Flint v1.0",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "recursive/flint-v1.0:free",
        "tier": "renewable",
        "modelName": "Recursive Flint v1.0 (free)",
        "type": "chat"
      },
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "recursive/flint-v1.0",
        "tier": "renewable",
        "modelName": "Recursive Flint v1.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "bge-m3",
    "name": "BGE-M3 (embeddings)",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "freeinference",
        "name": "FreeInference",
        "baseUrl": "https://freeinference.org/v1",
        "keyUrl": "https://freeinference.org",
        "modelId": "bge-m3",
        "tier": "permanent",
        "modelName": "BGE-M3 (embeddings)",
        "type": "embedding"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "bge-m3",
        "tier": "permanent",
        "modelName": "BGE-M3 (embeddings)",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "ernie-5.5-flash",
    "name": "ERNIE 5.5 Flash Preview",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "baidu/ernie-5.5-flash-preview:free",
        "tier": "permanent",
        "modelName": "ERNIE 5.5 Flash Preview",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "baidu/ernie-5.5-flash-preview:free",
        "tier": "renewable",
        "modelName": "ERNIE 5.5 Flash Preview",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-4.1v-thinking-flash",
    "name": "GLM-4.1V-Thinking-Flash",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "zhipu-bigmodel",
        "name": "Zhipu BigModel (China)",
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "keyUrl": "https://docs.bigmodel.cn/cn/guide/start/model-overview",
        "modelId": "glm-4.1v-thinking-flash",
        "tier": "permanent",
        "modelName": "GLM-4.1V-Thinking-Flash",
        "type": "chat"
      },
      {
        "provider": "novai",
        "name": "NovAI",
        "baseUrl": "https://aiapi-pro.com/v1",
        "keyUrl": "https://aiapi-pro.com/register",
        "modelId": "glm-4.1v-thinking-flash",
        "tier": "permanent",
        "modelName": "GLM-4.1V-Thinking-Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-4.5-flash",
    "name": "GLM-4.5-Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "z-ai",
        "name": "Z.AI (GLM)",
        "baseUrl": "https://api.z.ai/api/paas/v4",
        "keyUrl": "https://z.ai/",
        "modelId": "glm-4.5-flash",
        "tier": "permanent",
        "modelName": "GLM-4.5-Flash",
        "type": "chat"
      },
      {
        "provider": "zhipu-bigmodel",
        "name": "Zhipu BigModel (China)",
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "keyUrl": "https://docs.bigmodel.cn/cn/guide/start/model-overview",
        "modelId": "glm-4.5-flash",
        "tier": "permanent",
        "modelName": "GLM-4.5-Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.2",
    "name": "GLM-5.2",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "ZhipuAI/GLM-5.2",
        "tier": "permanent",
        "modelName": "GLM-5.2",
        "type": "chat"
      },
      {
        "provider": "regolo-ai",
        "name": "Regolo.ai",
        "baseUrl": "https://api.regolo.ai/v1",
        "keyUrl": "https://regolo.ai",
        "modelId": "glm5.2",
        "tier": "trial",
        "modelName": "GLM-5.2",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gpt-oss-safeguard-20b",
    "name": "GPT-OSS Safeguard 20B",
    "type": "moderation",
    "vision": false,
    "options": [
      {
        "provider": "groq",
        "name": "Groq",
        "baseUrl": "https://api.groq.com/openai/v1",
        "keyUrl": "https://console.groq.com/",
        "modelId": "openai/gpt-oss-safeguard-20b",
        "tier": "permanent",
        "modelName": "GPT-OSS Safeguard 20B",
        "type": "moderation"
      },
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "openai/gpt-oss-safeguard-20b",
        "tier": "renewable",
        "modelName": "GPT-OSS Safeguard 20B",
        "type": "moderation"
      }
    ]
  },
  {
    "family": "inkling-2-small",
    "name": "Inkling 2 Small",
    "type": "video",
    "vision": false,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "thinkingmachines/inkling-2-small:free",
        "tier": "renewable",
        "modelName": "Inkling 2 Small",
        "type": "video"
      },
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "thinkingmachines/inkling-2-small",
        "tier": "permanent",
        "modelName": "Inkling 2 Small",
        "type": "chat"
      }
    ]
  },
  {
    "family": "l3-8b-stheno-v3.2",
    "name": "L3 8B Stheno v3.2",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ai-horde",
        "name": "AI Horde (OpenAI-compatible front)",
        "baseUrl": "https://oai.aihorde.net/v1",
        "keyUrl": "https://aihorde.net",
        "modelId": "koboldcpp/L3-8B-Stheno-v3.2",
        "tier": "permanent",
        "modelName": "L3 8B Stheno v3.2",
        "type": "chat"
      },
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "Sao10K/L3-8B-Stheno-v3.2",
        "tier": "renewable",
        "modelName": "L3 8B Stheno v3.2",
        "type": "chat"
      }
    ]
  },
  {
    "family": "lfm3-1.7b",
    "name": "LFM3 1.7B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "liquid/lfm-3-1.7b:free",
        "tier": "permanent",
        "modelName": "LFM3 1.7B",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "liquid/lfm-3-1.7b:free",
        "tier": "renewable",
        "modelName": "LFM3 1.7B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "minimax-m2.7",
    "name": "MiniMax M2.7",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "gonka-broker",
        "name": "Gonka Broker",
        "baseUrl": "https://proxy.gonkabroker.com/v1",
        "keyUrl": "https://gonkabroker.com",
        "modelId": "MiniMaxAI/MiniMax-M2.7",
        "tier": "renewable",
        "modelName": "MiniMax M2.7",
        "type": "chat"
      },
      {
        "provider": "dahl-inference",
        "name": "Dahl Inference",
        "baseUrl": "https://inference.dahl.global/v1",
        "keyUrl": "https://inference.dahl.global/",
        "modelId": "MiniMaxAI/MiniMax-M2.7",
        "tier": "trial",
        "modelName": "MiniMax M2.7",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-nano-30b",
    "name": "Nemotron 3 Nano 30B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "nemotron3-nano-30b",
        "tier": "permanent",
        "modelName": "Nemotron 3 Nano 30B",
        "type": "chat"
      },
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "nvidia/nemotron-3-nano-30b-a3b",
        "tier": "renewable",
        "modelName": "Nemotron 3 Nano 30B A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-nano-omni-30b",
    "name": "Nemotron 3 Nano Omni 30B (reasoning)",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
        "tier": "permanent",
        "modelName": "Nemotron 3 Nano Omni 30B (reasoning)",
        "type": "chat"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "nemotron3-omni-30b",
        "tier": "permanent",
        "modelName": "Nemotron 3 Nano Omni 30B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-nano-omni-reasoning",
    "name": "Nemotron 3 Nano Omni Reasoning",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        "tier": "permanent",
        "modelName": "Nemotron 3 Nano Omni Reasoning",
        "type": "chat"
      },
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
        "tier": "renewable",
        "modelName": "Nemotron 3 Nano Omni Reasoning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nvidia-nemotron-3-ultra",
    "name": "NVIDIA Nemotron 3 Ultra",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "nvidia/nemotron-3-ultra-550b-a55b:free",
        "tier": "renewable",
        "modelName": "NVIDIA Nemotron 3 Ultra",
        "type": "chat"
      },
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "nvidia/nemotron-3-ultra-550b-a55b",
        "tier": "renewable",
        "modelName": "NVIDIA Nemotron 3 Ultra",
        "type": "chat"
      }
    ]
  },
  {
    "family": "particle-1",
    "name": "Particle-1",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "particle-ai/particle-1:free",
        "tier": "permanent",
        "modelName": "Particle-1",
        "type": "chat"
      },
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "particle-ai/particle-1:free",
        "tier": "renewable",
        "modelName": "Particle-1",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3-coder-30b",
    "name": "Qwen3 Coder 30B A3B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "qwen3-coder-30b-a3b-instruct",
        "tier": "trial",
        "modelName": "Qwen3 Coder 30B A3B",
        "type": "chat"
      },
      {
        "provider": "synap",
        "name": "Synap",
        "baseUrl": "https://synap402.com/v1",
        "keyUrl": "https://synap402.com/login",
        "modelId": "qwen3-coder-30b",
        "tier": "renewable",
        "modelName": "Qwen3 Coder 30B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-0.8b",
    "name": "Qwen3.5 0.8B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "inpherio",
        "name": "Inpherio",
        "baseUrl": "https://inpherio.co.uk/v1",
        "keyUrl": "https://inpherio.co.uk/",
        "modelId": "qwen3.5:0.8b",
        "tier": "renewable",
        "modelName": "Qwen3.5 0.8B",
        "type": "chat"
      },
      {
        "provider": "vlm-run-gateway",
        "name": "VLM Run Gateway",
        "baseUrl": "https://gateway.vlm.run/v1/openai",
        "keyUrl": "https://docs.vlm.run/gateway/rate-limits",
        "modelId": "qwen/qwen3.5-0.8b",
        "tier": "trial",
        "modelName": "Qwen3.5 0.8B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-4b",
    "name": "Qwen3.5 4B (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "mixlayer",
        "name": "Mixlayer",
        "baseUrl": "https://models.mixlayer.ai/v1",
        "keyUrl": "https://docs.mixlayer.com/credits-and-limits",
        "modelId": "qwen/qwen3.5-4b-free",
        "tier": "permanent",
        "modelName": "Qwen3.5 4B (free)",
        "type": "chat"
      },
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "Qwen/Qwen3.5-4B",
        "tier": "permanent",
        "modelName": "Qwen3.5 4B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.6-27b",
    "name": "Qwen3.6 27B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen3.6-27B",
        "tier": "permanent",
        "modelName": "Qwen3.6 27B",
        "type": "chat"
      },
      {
        "provider": "inferbase",
        "name": "Inferbase",
        "baseUrl": "https://api.inferbase.ai/v1",
        "keyUrl": "https://inferbase.ai",
        "modelId": "qwen3-6-27b",
        "tier": "renewable",
        "modelName": "Qwen3.6 27B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.8-flash",
    "name": "Qwen3.8 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "runcrate",
        "name": "Runcrate (free inference)",
        "baseUrl": "https://api.runcrate.ai/v1",
        "keyUrl": "https://www.runcrate.ai/inference/free",
        "modelId": "Qwen/Qwen3.8-Flash",
        "tier": "renewable",
        "modelName": "Qwen3.8 Flash",
        "type": "chat"
      },
      {
        "provider": "qwen",
        "name": "Qwen (Alibaba)",
        "baseUrl": "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
        "keyUrl": "https://bailian.console.alibabacloud.com/",
        "modelId": "qwen3.8-flash",
        "tier": "trial",
        "modelName": "Qwen3.8 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "step-5",
    "name": "Step 5 Preview",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "stepfun-ai/Step-5-Preview",
        "tier": "permanent",
        "modelName": "Step 5 Preview",
        "type": "chat"
      },
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "stepfun-ai/step-5-preview",
        "tier": "permanent",
        "modelName": "Step 5 Preview",
        "type": "chat"
      }
    ]
  },
  {
    "family": "whisper-large-v3",
    "name": "Whisper Large v3",
    "type": "transcription",
    "vision": false,
    "options": [
      {
        "provider": "groq",
        "name": "Groq",
        "baseUrl": "https://api.groq.com/openai/v1",
        "keyUrl": "https://console.groq.com/",
        "modelId": "whisper-large-v3",
        "tier": "permanent",
        "modelName": "Whisper Large v3",
        "type": "transcription"
      },
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "whisper-large-v3",
        "tier": "trial",
        "modelName": "Whisper Large v3",
        "type": "transcription"
      }
    ]
  },
  {
    "family": "whisper-large-v3-turbo",
    "name": "Whisper Large v3 Turbo",
    "type": "transcription",
    "vision": false,
    "options": [
      {
        "provider": "groq",
        "name": "Groq",
        "baseUrl": "https://api.groq.com/openai/v1",
        "keyUrl": "https://console.groq.com/",
        "modelId": "whisper-large-v3-turbo",
        "tier": "permanent",
        "modelName": "Whisper Large v3 Turbo",
        "type": "transcription"
      },
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "whisper-large-v3-turbo",
        "tier": "permanent",
        "modelName": "Whisper Large v3 Turbo",
        "type": "transcription"
      },
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/openai/whisper-large-v3-turbo",
        "tier": "permanent",
        "modelName": "Whisper Large v3 Turbo",
        "type": "transcription"
      }
    ]
  },
  {
    "family": "agnes-2.5-flash",
    "name": "Agnes 2.5 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "agnes-ai",
        "name": "Agnes AI",
        "baseUrl": "https://apihub.agnes-ai.com/v1",
        "keyUrl": "https://agnes-ai.com",
        "modelId": "agnes-2.5-flash",
        "tier": "permanent",
        "modelName": "Agnes 2.5 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "agnes-3.0-flash",
    "name": "Agnes 3.0 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "agnes-ai",
        "name": "Agnes AI",
        "baseUrl": "https://apihub.agnes-ai.com/v1",
        "keyUrl": "https://agnes-ai.com",
        "modelId": "agnes-3.0-flash",
        "tier": "permanent",
        "modelName": "Agnes 3.0 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "agnes-image-2.1-flash",
    "name": "Agnes Image 2.1 Flash (image)",
    "type": "image",
    "vision": false,
    "options": [
      {
        "provider": "agnes-ai",
        "name": "Agnes AI",
        "baseUrl": "https://apihub.agnes-ai.com/v1",
        "keyUrl": "https://agnes-ai.com",
        "modelId": "agnes-image-2.1-flash",
        "tier": "permanent",
        "modelName": "Agnes Image 2.1 Flash (image)",
        "type": "image"
      }
    ]
  },
  {
    "family": "aion-2.0",
    "name": "Aion 2.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aion-labs",
        "name": "Aion Labs",
        "baseUrl": "https://api.aionlabs.ai/v1",
        "keyUrl": "https://www.aionlabs.ai/pricing/",
        "modelId": "aion-labs/aion-2.0",
        "tier": "permanent",
        "modelName": "Aion 2.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "aion-3.0-mini",
    "name": "Aion 3.0 Mini",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aion-labs",
        "name": "Aion Labs",
        "baseUrl": "https://api.aionlabs.ai/v1",
        "keyUrl": "https://www.aionlabs.ai/pricing/",
        "modelId": "aion-labs/aion-3.0-mini",
        "tier": "permanent",
        "modelName": "Aion 3.0 Mini",
        "type": "chat"
      }
    ]
  },
  {
    "family": "aion-3.5-mini",
    "name": "Aion 3.5 Mini",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aion-labs",
        "name": "Aion Labs",
        "baseUrl": "https://api.aionlabs.ai/v1",
        "keyUrl": "https://www.aionlabs.ai/pricing/",
        "modelId": "aion-labs/aion-3.5-mini",
        "tier": "permanent",
        "modelName": "Aion 3.5 Mini",
        "type": "chat"
      }
    ]
  },
  {
    "family": "ampersand-v0.1",
    "name": "Ampersand v0.1",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "humansand/ampersand-v0.1",
        "tier": "renewable",
        "modelName": "Ampersand v0.1",
        "type": "chat"
      }
    ]
  },
  {
    "family": "apertus-70b",
    "name": "Apertus 70B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "regolo-ai",
        "name": "Regolo.ai",
        "baseUrl": "https://api.regolo.ai/v1",
        "keyUrl": "https://regolo.ai",
        "modelId": "apertus-70b",
        "tier": "trial",
        "modelName": "Apertus 70B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "auto-router",
    "name": "Auto router",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llm-kiwi",
        "name": "LLM.kiwi",
        "baseUrl": "https://api.llm.kiwi/v1",
        "keyUrl": "https://llm.kiwi/pricing",
        "modelId": "auto",
        "tier": "permanent",
        "modelName": "Auto router",
        "type": "chat"
      }
    ]
  },
  {
    "family": "aya-expanse-32b",
    "name": "Aya Expanse 32B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "c4ai-aya-expanse-32b",
        "tier": "permanent",
        "modelName": "Aya Expanse 32B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "baichuan-m3",
    "name": "Baichuan-M3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "baichuan-ai",
        "name": "Baichuan AI",
        "baseUrl": "https://api.baichuan-ai.com/v1",
        "keyUrl": "https://platform.baichuan-ai.com/",
        "modelId": "Baichuan-M3",
        "tier": "trial",
        "modelName": "Baichuan-M3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "baichuan-m3-plus",
    "name": "Baichuan-M3-Plus",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "baichuan-ai",
        "name": "Baichuan AI",
        "baseUrl": "https://api.baichuan-ai.com/v1",
        "keyUrl": "https://platform.baichuan-ai.com/",
        "modelId": "Baichuan-M3-Plus",
        "tier": "trial",
        "modelName": "Baichuan-M3-Plus",
        "type": "chat"
      }
    ]
  },
  {
    "family": "baichuan3-turbo-128k",
    "name": "Baichuan3-Turbo-128k",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "baichuan-ai",
        "name": "Baichuan AI",
        "baseUrl": "https://api.baichuan-ai.com/v1",
        "keyUrl": "https://platform.baichuan-ai.com/",
        "modelId": "Baichuan3-Turbo-128k",
        "tier": "trial",
        "modelName": "Baichuan3-Turbo-128k",
        "type": "chat"
      }
    ]
  },
  {
    "family": "baichuan4",
    "name": "Baichuan4",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "baichuan-ai",
        "name": "Baichuan AI",
        "baseUrl": "https://api.baichuan-ai.com/v1",
        "keyUrl": "https://platform.baichuan-ai.com/",
        "modelId": "Baichuan4",
        "tier": "trial",
        "modelName": "Baichuan4",
        "type": "chat"
      }
    ]
  },
  {
    "family": "baichuan4-air",
    "name": "Baichuan4-Air",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "baichuan-ai",
        "name": "Baichuan AI",
        "baseUrl": "https://api.baichuan-ai.com/v1",
        "keyUrl": "https://platform.baichuan-ai.com/",
        "modelId": "Baichuan4-Air",
        "tier": "trial",
        "modelName": "Baichuan4-Air",
        "type": "chat"
      }
    ]
  },
  {
    "family": "baichuan4-turbo",
    "name": "Baichuan4-Turbo",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "baichuan-ai",
        "name": "Baichuan AI",
        "baseUrl": "https://api.baichuan-ai.com/v1",
        "keyUrl": "https://platform.baichuan-ai.com/",
        "modelId": "Baichuan4-Turbo",
        "tier": "trial",
        "modelName": "Baichuan4-Turbo",
        "type": "chat"
      }
    ]
  },
  {
    "family": "beam-1.0",
    "name": "Beam 1.0 (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "reflection/beam-free",
        "tier": "renewable",
        "modelName": "Beam 1.0 (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "ceres-1.0",
    "name": "Ceres 1.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "ceres-1.0",
        "tier": "permanent",
        "modelName": "Ceres 1.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "ceres-1.0-pro",
    "name": "Ceres 1.0 Pro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "ceres-1.0-pro",
        "tier": "permanent",
        "modelName": "Ceres 1.0 Pro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "chatdolphin",
    "name": "ChatDolphin",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nlp-cloud",
        "name": "NLP Cloud",
        "baseUrl": "https://api.nlpcloud.io/v1",
        "keyUrl": "https://nlpcloud.com/",
        "modelId": "chatdolphin",
        "tier": "permanent",
        "modelName": "ChatDolphin",
        "type": "chat"
      }
    ]
  },
  {
    "family": "coding-glm-5.3",
    "name": "Coding GLM 5.3 (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "coding-glm-5.3-free",
        "tier": "renewable",
        "modelName": "Coding GLM 5.3 (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "coding-glm-5.3-flash",
    "name": "Coding GLM 5.3 Flash (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "coding-glm-5.3-flash-free",
        "tier": "renewable",
        "modelName": "Coding GLM 5.3 Flash (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "coding-kimi-k3",
    "name": "Coding Kimi K3 (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "coding-kimi-k3-free",
        "tier": "renewable",
        "modelName": "Coding Kimi K3 (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "coding-minimax-m3",
    "name": "Coding MiniMax M3 (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "coding-minimax-m3-free",
        "tier": "renewable",
        "modelName": "Coding MiniMax M3 (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "cogvideox-flash",
    "name": "CogVideoX-Flash",
    "type": "video",
    "vision": false,
    "options": [
      {
        "provider": "novai",
        "name": "NovAI",
        "baseUrl": "https://aiapi-pro.com/v1",
        "keyUrl": "https://aiapi-pro.com/register",
        "modelId": "cogvideox-flash",
        "tier": "permanent",
        "modelName": "CogVideoX-Flash",
        "type": "video"
      }
    ]
  },
  {
    "family": "cogview-3-flash",
    "name": "CogView-3-Flash",
    "type": "image",
    "vision": false,
    "options": [
      {
        "provider": "novai",
        "name": "NovAI",
        "baseUrl": "https://aiapi-pro.com/v1",
        "keyUrl": "https://aiapi-pro.com/register",
        "modelId": "cogview-3-flash",
        "tier": "permanent",
        "modelName": "CogView-3-Flash",
        "type": "image"
      }
    ]
  },
  {
    "family": "cohere-north-mini-code",
    "name": "Cohere North Mini Code",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "cohere/north-mini-code:free",
        "tier": "renewable",
        "modelName": "Cohere North Mini Code",
        "type": "chat"
      }
    ]
  },
  {
    "family": "command-a",
    "name": "Command A (111B)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-a-03-2025",
        "tier": "permanent",
        "modelName": "Command A (111B)",
        "type": "chat"
      },
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-a-plus-05-2026",
        "tier": "permanent",
        "modelName": "Command A+",
        "type": "chat"
      }
    ]
  },
  {
    "family": "command-a-reasoning",
    "name": "Command A Reasoning",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-a-reasoning-08-2025",
        "tier": "permanent",
        "modelName": "Command A Reasoning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "command-a-translate",
    "name": "Command A Translate",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-a-translate-08-2025",
        "tier": "permanent",
        "modelName": "Command A Translate",
        "type": "chat"
      }
    ]
  },
  {
    "family": "command-a-vision",
    "name": "Command A Vision",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-a-vision-07-2025",
        "tier": "permanent",
        "modelName": "Command A Vision",
        "type": "chat"
      }
    ]
  },
  {
    "family": "command-r",
    "name": "Command R+ (08-2024)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-r-plus-08-2024",
        "tier": "permanent",
        "modelName": "Command R+ (08-2024)",
        "type": "chat"
      },
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-r-08-2024",
        "tier": "permanent",
        "modelName": "Command R (08-2024)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "command-r7b",
    "name": "Command R7B (12-2024)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "command-r7b-12-2024",
        "tier": "permanent",
        "modelName": "Command R7B (12-2024)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "cosmos-reason-2-8b",
    "name": "Cosmos Reason 2 8B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/cosmos-reason2-8b",
        "tier": "permanent",
        "modelName": "Cosmos Reason 2 8B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-r1-0528-qwen3-8b",
    "name": "DeepSeek R1 0528 Qwen3 8B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "deepseek-ai/DeepSeek-R1-0528-Qwen3-8B",
        "tier": "permanent",
        "modelName": "DeepSeek R1 0528 Qwen3 8B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4.1-flash-free",
    "name": "DeepSeek V4.1 Flash (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "beatapi",
        "name": "BeatAPI",
        "baseUrl": "https://api.beatapi.io/v1",
        "keyUrl": "https://beatapi.io/dashboard/apikeys",
        "modelId": "deepseek-v4.1-flash-free",
        "tier": "renewable",
        "modelName": "DeepSeek V4.1 Flash (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4.1-flash-1017-abliterated",
    "name": "DeepSeek V4.1 Flash 1017 Abliterated",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "deepseek-v4.1-flash-1017-abliterated",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash 1017 Abliterated",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4.1-flash-1017-exl3-2.5bpw",
    "name": "DeepSeek V4.1 Flash 1017 EXL3 2.5bpw",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "bf16/deepseek-v4.1-flash-1017-exl3-2.5bpw",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash 1017 EXL3 2.5bpw",
        "type": "chat"
      }
    ]
  },
  {
    "family": "deepseek-v4.1-flash-1017-fast-abliterated",
    "name": "DeepSeek V4.1 Flash 1017 Fast Abliterated",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "deepseek-v4.1-flash-abliterated-fast",
        "tier": "trial",
        "modelName": "DeepSeek V4.1 Flash 1017 Fast Abliterated",
        "type": "chat"
      }
    ]
  },
  {
    "family": "devstral-2-123b",
    "name": "Devstral 2 123B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "devstral-2-123b-instruct-2512",
        "tier": "trial",
        "modelName": "Devstral 2 123B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "diffusiongemma-26b",
    "name": "DiffusionGemma 26B A4B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "vlm-run-gateway",
        "name": "VLM Run Gateway",
        "baseUrl": "https://gateway.vlm.run/v1/openai",
        "keyUrl": "https://docs.vlm.run/gateway/rate-limits",
        "modelId": "google/diffusiongemma-26b-a4b-it",
        "tier": "trial",
        "modelName": "DiffusionGemma 26B A4B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "dots3-note",
    "name": "Dots3-Note Preview",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "dots-studio/dots-3-note-preview:free",
        "tier": "renewable",
        "modelName": "Dots3-Note Preview",
        "type": "chat"
      }
    ]
  },
  {
    "family": "doubao-seed-2.1-pro",
    "name": "Doubao Seed 2.1 Pro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "volcengine-ark",
        "name": "Volcengine Ark (ByteDance Doubao)",
        "baseUrl": "https://ark.cn-beijing.volces.com/api/v3",
        "keyUrl": "https://www.volcengine.com/product/ark",
        "modelId": "doubao-seed-2-1-pro-260915",
        "tier": "trial",
        "modelName": "Doubao Seed 2.1 Pro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "doubao-seed-2.1-turbo",
    "name": "Doubao Seed 2.1 Turbo",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "volcengine-ark",
        "name": "Volcengine Ark (ByteDance Doubao)",
        "baseUrl": "https://ark.cn-beijing.volces.com/api/v3",
        "keyUrl": "https://www.volcengine.com/product/ark",
        "modelId": "doubao-seed-2-1-turbo-260628",
        "tier": "trial",
        "modelName": "Doubao Seed 2.1 Turbo",
        "type": "chat"
      }
    ]
  },
  {
    "family": "doubao-seed-evolving",
    "name": "Doubao Seed Evolving",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "volcengine-ark",
        "name": "Volcengine Ark (ByteDance Doubao)",
        "baseUrl": "https://ark.cn-beijing.volces.com/api/v3",
        "keyUrl": "https://www.volcengine.com/product/ark",
        "modelId": "doubao-seed-evolving",
        "tier": "trial",
        "modelName": "Doubao Seed Evolving",
        "type": "chat"
      }
    ]
  },
  {
    "family": "embeddinggemma-2-270m",
    "name": "EmbeddingGemma 2 270M",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "inpherio",
        "name": "Inpherio",
        "baseUrl": "https://inpherio.co.uk/v1",
        "keyUrl": "https://inpherio.co.uk/",
        "modelId": "embeddinggemma-2:270m",
        "tier": "renewable",
        "modelName": "EmbeddingGemma 2 270M",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "ernie-4.5-300b",
    "name": "ERNIE 4.5 300B A47B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "PaddlePaddle/ERNIE-4.5-300B-A47B-PT",
        "tier": "permanent",
        "modelName": "ERNIE 4.5 300B A47B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "fine-tuned-llama-3.3-70b",
    "name": "Fine-tuned LLaMA 3.3 70B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nlp-cloud",
        "name": "NLP Cloud",
        "baseUrl": "https://api.nlpcloud.io/v1",
        "keyUrl": "https://nlpcloud.com/",
        "modelId": "finetuned-llama-3-70b",
        "tier": "permanent",
        "modelName": "Fine-tuned LLaMA 3.3 70B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "ganymede-1.1",
    "name": "Ganymede 1.1",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "ganymede-1.1",
        "tier": "permanent",
        "modelName": "Ganymede 1.1",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-2.5-flash",
    "name": "Gemini 2.5 Flash",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "vercel-ai-gateway",
        "name": "Vercel AI Gateway",
        "baseUrl": "https://ai-gateway.vercel.sh/v1",
        "keyUrl": "https://vercel.com/ai-gateway",
        "modelId": "google/gemini-2.5-flash",
        "tier": "renewable",
        "modelName": "Gemini 2.5 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-3-flash",
    "name": "Gemini 3 Flash Preview",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemini-3-flash-preview",
        "tier": "permanent",
        "modelName": "Gemini 3 Flash Preview",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-3.1-flash-lite",
    "name": "Gemini 3.1 Flash-Lite",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemini-3.1-flash-lite",
        "tier": "permanent",
        "modelName": "Gemini 3.1 Flash-Lite",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-3.5-flash-lite",
    "name": "Gemini 3.5 Flash-Lite",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemini-3.5-flash-lite",
        "tier": "permanent",
        "modelName": "Gemini 3.5 Flash-Lite",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-3.6-flash",
    "name": "Gemini 3.6 Flash",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemini-3.6-flash",
        "tier": "permanent",
        "modelName": "Gemini 3.6 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-3.8-flash",
    "name": "Gemini 3.8 Flash",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemini-3.8-flash",
        "tier": "permanent",
        "modelName": "Gemini 3.8 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemini-4-hydrogen",
    "name": "Gemini 4 Hydrogen",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "google-ai-studio",
        "name": "Google AI Studio",
        "baseUrl": "https://generativelanguage.googleapis.com/v1beta/openai",
        "keyUrl": "https://aistudio.google.com/",
        "modelId": "gemini-4-hydrogen",
        "tier": "permanent",
        "modelName": "Gemini 4 Hydrogen",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-3-12b",
    "name": "Gemma 3 12B IT",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "google/gemma-3-12b-it",
        "tier": "permanent",
        "modelName": "Gemma 3 12B IT",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-3-27b",
    "name": "Gemma 3 27B IT",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "gemma-3-27b-it",
        "tier": "trial",
        "modelName": "Gemma 3 27B IT",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-3n-4b",
    "name": "Gemma 3n 4B (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "anyapi",
        "name": "AnyAPI",
        "baseUrl": "https://api.anyapi.ai/v1",
        "keyUrl": "https://dash.anyapi.ai/",
        "modelId": "google/gemma-3n-4b:free",
        "tier": "renewable",
        "modelName": "Gemma 3n 4B (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-4-12b",
    "name": "Gemma 4 12B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "munito",
        "name": "Munito AI",
        "baseUrl": "https://api.munito.ai/inference/v1",
        "keyUrl": "https://console.munito.ai/",
        "modelId": "google/gemma-4-12b",
        "tier": "renewable",
        "modelName": "Gemma 4 12B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-e4b",
    "name": "Gemma E4B Free",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "simplellm",
        "name": "SimpleLLM",
        "baseUrl": "https://api.simplellm.eu/v1",
        "keyUrl": "https://simplellm.eu/docs/",
        "modelId": "free-gemma-4-E4B",
        "tier": "renewable",
        "modelName": "Gemma E4B Free",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-ocr",
    "name": "GLM OCR",
    "type": "ocr",
    "vision": false,
    "options": [
      {
        "provider": "vlm-run-gateway",
        "name": "VLM Run Gateway",
        "baseUrl": "https://gateway.vlm.run/v1/openai",
        "keyUrl": "https://docs.vlm.run/gateway/rate-limits",
        "modelId": "zai-org/glm-ocr",
        "tier": "trial",
        "modelName": "GLM OCR",
        "type": "ocr"
      }
    ]
  },
  {
    "family": "glm-4-9b-0414",
    "name": "GLM-4 9B 0414",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "THUDM/GLM-4-9B-0414",
        "tier": "permanent",
        "modelName": "GLM-4 9B 0414",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-4-flash-250414",
    "name": "GLM-4-Flash-250414",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "zhipu-bigmodel",
        "name": "Zhipu BigModel (China)",
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "keyUrl": "https://docs.bigmodel.cn/cn/guide/start/model-overview",
        "modelId": "glm-4-flash-250414",
        "tier": "permanent",
        "modelName": "GLM-4-Flash-250414",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-4v-flash",
    "name": "GLM-4V-Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "zhipu-bigmodel",
        "name": "Zhipu BigModel (China)",
        "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
        "keyUrl": "https://docs.bigmodel.cn/cn/guide/start/model-overview",
        "modelId": "glm-4v-flash",
        "tier": "permanent",
        "modelName": "GLM-4V-Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.1",
    "name": "GLM-5.1",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "friendli-ai",
        "name": "Friendli AI",
        "baseUrl": "https://inference.friendli.ai/v1",
        "keyUrl": "https://friendli.ai/",
        "modelId": "zai-org/GLM-5.1",
        "tier": "trial",
        "modelName": "GLM-5.1",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.3-abliterated",
    "name": "GLM-5.3 Abliterated",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "glm-5.3-abliterated",
        "tier": "trial",
        "modelName": "GLM-5.3 Abliterated",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.3-flash-abliterated",
    "name": "GLM-5.3 Flash Abliterated",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "glm-5.3-flash-abliterated",
        "tier": "trial",
        "modelName": "GLM-5.3 Flash Abliterated",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.3-flash-vision",
    "name": "GLM-5.3 Flash Vision (Uncensored)",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "zai-org/glm-5.3-flash-uncensored",
        "tier": "trial",
        "modelName": "GLM-5.3 Flash Vision (Uncensored)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-5.3-flash-free",
    "name": "GLM-5.3-Flash (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "beatapi",
        "name": "BeatAPI",
        "baseUrl": "https://api.beatapi.io/v1",
        "keyUrl": "https://beatapi.io/dashboard/apikeys",
        "modelId": "glm-5.3-flash-free",
        "tier": "renewable",
        "modelName": "GLM-5.3-Flash (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "glm-z1-9b",
    "name": "GLM-Z1 9B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "THUDM/GLM-Z1-9B-0414",
        "tier": "permanent",
        "modelName": "GLM-Z1 9B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "granite-3.3-2b",
    "name": "Granite 3.3 2B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "inpherio",
        "name": "Inpherio",
        "baseUrl": "https://inpherio.co.uk/v1",
        "keyUrl": "https://inpherio.co.uk/",
        "modelId": "granite3.3:2b",
        "tier": "renewable",
        "modelName": "Granite 3.3 2B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "hanzo-zen",
    "name": "Hanzo Zen",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "hanzo-ai",
        "name": "Hanzo AI",
        "baseUrl": "https://api.hanzo.ai/v1",
        "keyUrl": "https://hanzo.ai/",
        "modelId": "hanzo/zen",
        "tier": "renewable",
        "modelName": "Hanzo Zen",
        "type": "chat"
      }
    ]
  },
  {
    "family": "holo2-30b",
    "name": "Holo2 30B A3B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "holo2-30b-a3b",
        "tier": "trial",
        "modelName": "Holo2 30B A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "hunyuan-hy4-flash",
    "name": "Hunyuan Hy4 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nous-portal",
        "name": "Nous Portal",
        "baseUrl": "https://inference-api.nousresearch.com/v1",
        "keyUrl": "https://portal.nousresearch.com",
        "modelId": "tencent/hy4-flash:free",
        "tier": "permanent",
        "modelName": "Hunyuan Hy4 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "hy4-flash-free",
    "name": "Hunyuan HY4 Flash (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "beatapi",
        "name": "BeatAPI",
        "baseUrl": "https://api.beatapi.io/v1",
        "keyUrl": "https://beatapi.io/dashboard/apikeys",
        "modelId": "hy4-flash-free",
        "tier": "renewable",
        "modelName": "Hunyuan HY4 Flash (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "inclusionai-ling-3.1-flash",
    "name": "inclusionAI Ling 3.1 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "novita/ling-3.1-flash",
        "tier": "renewable",
        "modelName": "inclusionAI Ling 3.1 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "intern-s2",
    "name": "Intern-S2 Preview",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Shanghai_AI_Laboratory/Intern-S2-Preview",
        "tier": "permanent",
        "modelName": "Intern-S2 Preview",
        "type": "chat"
      }
    ]
  },
  {
    "family": "internvl3.5-241b",
    "name": "InternVL3.5 241B A28B",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "OpenGVLab/InternVL3_5-241B-A28B",
        "tier": "permanent",
        "modelName": "InternVL3.5 241B A28B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "jina-colbert-v2",
    "name": "Jina ColBERT v2",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "jina-ai",
        "name": "Jina AI (Embeddings / Reader API)",
        "baseUrl": "https://api.jina.ai/v1",
        "keyUrl": "https://jina.ai/embeddings/",
        "modelId": "jina-colbert-v2",
        "tier": "trial",
        "modelName": "Jina ColBERT v2",
        "type": "chat"
      }
    ]
  },
  {
    "family": "jina-embeddings-v3",
    "name": "Jina Embeddings v3",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "jina-ai",
        "name": "Jina AI (Embeddings / Reader API)",
        "baseUrl": "https://api.jina.ai/v1",
        "keyUrl": "https://jina.ai/embeddings/",
        "modelId": "jina-embeddings-v3",
        "tier": "trial",
        "modelName": "Jina Embeddings v3",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "jina-embeddings-v5-omni-small",
    "name": "Jina Embeddings v5 Omni Small",
    "type": "embedding",
    "vision": true,
    "options": [
      {
        "provider": "jina-ai",
        "name": "Jina AI (Embeddings / Reader API)",
        "baseUrl": "https://api.jina.ai/v1",
        "keyUrl": "https://jina.ai/embeddings/",
        "modelId": "jina-embeddings-v5-omni-small",
        "tier": "trial",
        "modelName": "Jina Embeddings v5 Omni Small",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "jina-embeddings-v5-text-nano",
    "name": "Jina Embeddings v5 Text Nano",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "jina-ai",
        "name": "Jina AI (Embeddings / Reader API)",
        "baseUrl": "https://api.jina.ai/v1",
        "keyUrl": "https://jina.ai/embeddings/",
        "modelId": "jina-embeddings-v5-text-nano",
        "tier": "trial",
        "modelName": "Jina Embeddings v5 Text Nano",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "jina-embeddings-v5-text-small",
    "name": "Jina Embeddings v5 Text Small",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "jina-ai",
        "name": "Jina AI (Embeddings / Reader API)",
        "baseUrl": "https://api.jina.ai/v1",
        "keyUrl": "https://jina.ai/embeddings/",
        "modelId": "jina-embeddings-v5-text-small",
        "tier": "trial",
        "modelName": "Jina Embeddings v5 Text Small",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "k-exaone-2.5",
    "name": "K-EXAONE 2.5",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llmtr",
        "name": "LLMTR",
        "baseUrl": "https://llmtr.com/v1",
        "keyUrl": "https://llmtr.com/en/terms",
        "modelId": "lgai/k-exaone-2.5",
        "tier": "renewable",
        "modelName": "K-EXAONE 2.5",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kado-overflow",
    "name": "Kado Overflow (DeepSeek-V4-Flash)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kado",
        "name": "Kado",
        "baseUrl": "https://api.kado.so/v1",
        "keyUrl": "https://kado.so/",
        "modelId": "kado-overflow",
        "tier": "permanent",
        "modelName": "Kado Overflow (DeepSeek-V4-Flash)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kado-standard",
    "name": "Kado Standard (DeepSeek-V4.1-Flash-1017)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kado",
        "name": "Kado",
        "baseUrl": "https://api.kado.so/v1",
        "keyUrl": "https://kado.so/",
        "modelId": "kado",
        "tier": "permanent",
        "modelName": "Kado Standard (DeepSeek-V4.1-Flash-1017)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kilo-auto",
    "name": "Kilo Auto (Free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "kilo-auto/free",
        "tier": "permanent",
        "modelName": "Kilo Auto (Free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kimi-k2.6",
    "name": "Kimi K2.6",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "pollinations-ai",
        "name": "Pollinations.ai",
        "baseUrl": "https://gen.pollinations.ai/v1",
        "keyUrl": "https://pollinations.ai",
        "modelId": "moonshotai/kimi-k2.6",
        "tier": "permanent",
        "modelName": "Kimi K2.6",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kimi-k2.7-code",
    "name": "Kimi K2.7 Code",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "hpc-ai-model-apis",
        "name": "HPC-AI Model APIs",
        "baseUrl": "https://api.hpc-ai.com/inference/v1",
        "keyUrl": "https://www.hpc-ai.com/model-apis",
        "modelId": "moonshotai/kimi-k2.7-code",
        "tier": "trial",
        "modelName": "Kimi K2.7 Code",
        "type": "chat"
      }
    ]
  },
  {
    "family": "kimi-k3.1-pro-abliterated",
    "name": "Kimi K3.1 Pro Abliterated",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "uncensoredlabs",
        "name": "UncensoredLabs",
        "baseUrl": "https://uncensoredlabs.dev/v1",
        "keyUrl": "https://uncensoredlabs.dev/",
        "modelId": "kimi-k3.1-pro-abliterated",
        "tier": "trial",
        "modelName": "Kimi K3.1 Pro Abliterated",
        "type": "chat"
      }
    ]
  },
  {
    "family": "l3-70b-euryale-v2.1",
    "name": "L3 70B Euryale v2.1",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "Sao10K/L3-70B-Euryale-v2.1",
        "tier": "renewable",
        "modelName": "L3 70B Euryale v2.1",
        "type": "chat"
      }
    ]
  },
  {
    "family": "l3.3-ms-nevoria-70b",
    "name": "L3.3 MS Nevoria 70B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "Steelskull/L3.3-MS-Nevoria-70b",
        "tier": "renewable",
        "modelName": "L3.3 MS Nevoria 70B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "ling-3.2-flash",
    "name": "Ling 3.2 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "inclusionai/ling-3.2-flash:free",
        "tier": "renewable",
        "modelName": "Ling 3.2 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "llama-3.1-8b",
    "name": "Llama 3.1 8B Free",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "simplellm",
        "name": "SimpleLLM",
        "baseUrl": "https://api.simplellm.eu/v1",
        "keyUrl": "https://simplellm.eu/docs/",
        "modelId": "free-Llama-3.1-8B-Instruct",
        "tier": "renewable",
        "modelName": "Llama 3.1 8B Free",
        "type": "chat"
      }
    ]
  },
  {
    "family": "llama-3.2-1b",
    "name": "Llama 3.2 1B Instruct",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ai-horde",
        "name": "AI Horde (OpenAI-compatible front)",
        "baseUrl": "https://oai.aihorde.net/v1",
        "keyUrl": "https://aihorde.net",
        "modelId": "koboldcpp/Llama-3.2-1B-Instruct",
        "tier": "permanent",
        "modelName": "Llama 3.2 1B Instruct",
        "type": "chat"
      }
    ]
  },
  {
    "family": "llama-sea-lion-v3.5-70b-reasoning",
    "name": "Llama SEA-LION v3.5 70B Reasoning",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "sea-lion-api",
        "name": "SEA-LION API",
        "baseUrl": "https://api.sea-lion.ai/v1",
        "keyUrl": "https://docs.sea-lion.ai/guides/inferencing/api",
        "modelId": "aisingapore/Llama-SEA-LION-v3.5-70B-R",
        "tier": "permanent",
        "modelName": "Llama SEA-LION v3.5 70B Reasoning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "auto",
    "name": "Logfare Auto (router)",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "logfare",
        "name": "Logfare",
        "baseUrl": "https://logfare.ai/v1",
        "keyUrl": "https://logfare.ai/register",
        "modelId": "logfare/auto",
        "tier": "permanent",
        "modelName": "Logfare Auto (router)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "longcat-flash-lite",
    "name": "LongCat Flash Lite",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "meituan-longcat/LongCat-Flash-Lite",
        "tier": "permanent",
        "modelName": "LongCat Flash Lite",
        "type": "chat"
      }
    ]
  },
  {
    "family": "manta-flash-1.0",
    "name": "Manta Flash 1.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "meganova-ai/manta-flash-1.0",
        "tier": "renewable",
        "modelName": "Manta Flash 1.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "manta-mini-1.0",
    "name": "Manta Mini 1.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "meganova-ai/manta-mini-1.0",
        "tier": "renewable",
        "modelName": "Manta Mini 1.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "manta-pro-1.0",
    "name": "Manta Pro 1.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "meganova-ai/manta-pro-1.0",
        "tier": "renewable",
        "modelName": "Manta Pro 1.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mercury-2",
    "name": "Mercury 2",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "inception-labs",
        "name": "Inception Labs",
        "baseUrl": "https://api.inceptionlabs.ai/v1",
        "keyUrl": "https://www.inceptionlabs.ai/",
        "modelId": "mercury-2",
        "tier": "trial",
        "modelName": "Mercury 2",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mercury-2.5",
    "name": "Mercury 2.5",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "inception-labs",
        "name": "Inception Labs",
        "baseUrl": "https://api.inceptionlabs.ai/v1",
        "keyUrl": "https://www.inceptionlabs.ai/",
        "modelId": "mercury-2.5",
        "tier": "trial",
        "modelName": "Mercury 2.5",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mercury-3",
    "name": "Mercury 3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "inception-labs",
        "name": "Inception Labs",
        "baseUrl": "https://api.inceptionlabs.ai/v1",
        "keyUrl": "https://www.inceptionlabs.ai/",
        "modelId": "mercury-3",
        "tier": "trial",
        "modelName": "Mercury 3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "meta-muse-glimmer-30b",
    "name": "Meta Muse Glimmer 30B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "nvidia/muse-glimmer-30b",
        "tier": "renewable",
        "modelName": "Meta Muse Glimmer 30B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "minicpm-v-4.7-35b",
    "name": "MiniCPM-V-4.7-35B-A3B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "amd-radeon-cloud",
        "name": "AMD Radeon Cloud (Token Factory)",
        "baseUrl": "https://developer.amd.com.cn/radeon/api/v1",
        "keyUrl": "https://developer.amd.com.cn/radeon/tokenfactory",
        "modelId": "MiniCPM-V-4.7-35B-A3B",
        "tier": "renewable",
        "modelName": "MiniCPM-V-4.7-35B-A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "minimax-m2.5",
    "name": "MiniMax M2.5",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llm-kiwi",
        "name": "LLM.kiwi",
        "baseUrl": "https://api.llm.kiwi/v1",
        "keyUrl": "https://llm.kiwi/pricing",
        "modelId": "minimax-m2.5",
        "tier": "permanent",
        "modelName": "MiniMax M2.5",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-large-3",
    "name": "Mistral Large 3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "pollinations-ai",
        "name": "Pollinations.ai",
        "baseUrl": "https://gen.pollinations.ai/v1",
        "keyUrl": "https://pollinations.ai",
        "modelId": "mistralai/mistral-large-3",
        "tier": "permanent",
        "modelName": "Mistral Large 3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-large-4",
    "name": "Mistral Large 4",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "mistralai/mistral-large-4-1t-a52b",
        "tier": "permanent",
        "modelName": "Mistral Large 4",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-leanstral-1.5",
    "name": "Mistral Leanstral 1.5",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "requesty",
        "name": "Requesty",
        "baseUrl": "https://router.requesty.ai/v1",
        "keyUrl": "https://requesty.ai/",
        "modelId": "mistral/leanstral-1-5",
        "tier": "renewable",
        "modelName": "Mistral Leanstral 1.5",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-medium-3.5-128b",
    "name": "Mistral Medium 3.5 128B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "mistral-medium-3.5-128b",
        "tier": "trial",
        "modelName": "Mistral Medium 3.5 128B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-small-4-119b",
    "name": "Mistral Small 4 119B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "regolo-ai",
        "name": "Regolo.ai",
        "baseUrl": "https://api.regolo.ai/v1",
        "keyUrl": "https://regolo.ai",
        "modelId": "mistral-small-4-119b",
        "tier": "trial",
        "modelName": "Mistral Small 4 119B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mn-violet-lotus-12b",
    "name": "MN Violet Lotus 12B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "FallenMerick/MN-Violet-Lotus-12B",
        "tier": "renewable",
        "modelName": "MN Violet Lotus 12B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "muse-glimmer-30b",
    "name": "Muse Glimmer 30B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "meta/muse-glimmer-30b",
        "tier": "permanent",
        "modelName": "Muse Glimmer 30B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-nano-omni-30b-reasoning",
    "name": "Nemotron 3 Nano Omni 30B A3B Reasoning",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        "tier": "renewable",
        "modelName": "Nemotron 3 Nano Omni 30B A3B Reasoning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-nano-omni-30b-a3b-reasoning",
    "name": "Nemotron 3 Nano Omni 30B A3B Reasoning",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
        "tier": "permanent",
        "modelName": "Nemotron 3 Nano Omni 30B A3B Reasoning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-super",
    "name": "Nemotron 3 Super",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "llm-kiwi",
        "name": "LLM.kiwi",
        "baseUrl": "https://api.llm.kiwi/v1",
        "keyUrl": "https://llm.kiwi/pricing",
        "modelId": "nemotron-3-super",
        "tier": "permanent",
        "modelName": "Nemotron 3 Super",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3.5-bolt",
    "name": "Nemotron 3.5 Bolt",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "nvidia/nemotron-3.5-bolt",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Bolt",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3.5-bolt-e4b",
    "name": "Nemotron 3.5 Bolt E4B (vision)",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/nemotron-3.5-bolt-e4b",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Bolt E4B (vision)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nemotron-3-super-120b",
    "name": "Nemotron 3.5 Super 120B",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "nvidia/nemotron-3-super-120b",
        "tier": "permanent",
        "modelName": "Nemotron 3.5 Super 120B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nex-n2.5-pro",
    "name": "Nex N2.5 Pro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "nex-agi/Nex-N2.5-Pro",
        "tier": "permanent",
        "modelName": "Nex N2.5 Pro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "north-mini-code",
    "name": "North Mini Code",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cohere",
        "name": "Cohere",
        "baseUrl": "https://api.cohere.ai/compatibility/v1",
        "keyUrl": "https://cohere.com/",
        "modelId": "north-mini-code-1.0",
        "tier": "permanent",
        "modelName": "North Mini Code",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nvidia-nemotron-3.5-lightning",
    "name": "NVIDIA Nemotron 3.5 Lightning",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "openrouter",
        "name": "OpenRouter",
        "baseUrl": "https://openrouter.ai/api/v1",
        "keyUrl": "https://openrouter.ai/",
        "modelId": "nvidia/nemotron-3.5-lightning:free",
        "tier": "renewable",
        "modelName": "NVIDIA Nemotron 3.5 Lightning",
        "type": "chat"
      }
    ]
  },
  {
    "family": "nvr-tts-de-de",
    "name": "nvr-tts-de-de",
    "type": "speech",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "nvr-tts-de-de",
        "tier": "permanent",
        "modelName": "nvr-tts-de-de",
        "type": "speech"
      }
    ]
  },
  {
    "family": "nvr-tts-en-us",
    "name": "nvr-tts-en-us",
    "type": "speech",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "nvr-tts-en-us",
        "tier": "permanent",
        "modelName": "nvr-tts-en-us",
        "type": "speech"
      }
    ]
  },
  {
    "family": "nvr-tts-es-es",
    "name": "nvr-tts-es-es",
    "type": "speech",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "nvr-tts-es-es",
        "tier": "permanent",
        "modelName": "nvr-tts-es-es",
        "type": "speech"
      }
    ]
  },
  {
    "family": "nvr-tts",
    "name": "nvr-tts-it-it",
    "type": "speech",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "nvr-tts-it-it",
        "tier": "permanent",
        "modelName": "nvr-tts-it-it",
        "type": "speech"
      }
    ]
  },
  {
    "family": "pixtral-12b",
    "name": "Pixtral 12B",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "pixtral-12b-2409",
        "tier": "trial",
        "modelName": "Pixtral 12B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "plugsky-lite",
    "name": "plugsky-lite",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "plugsky",
        "name": "Plugsky",
        "baseUrl": "https://api.plugsky.com/v1",
        "keyUrl": "https://plugsky.com/",
        "modelId": "plugsky-lite",
        "tier": "permanent",
        "modelName": "plugsky-lite",
        "type": "chat"
      }
    ]
  },
  {
    "family": "plugsky-micro",
    "name": "plugsky-micro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "plugsky",
        "name": "Plugsky",
        "baseUrl": "https://api.plugsky.com/v1",
        "keyUrl": "https://plugsky.com/",
        "modelId": "plugsky-micro",
        "tier": "permanent",
        "modelName": "plugsky-micro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "pluto-1.1-flash",
    "name": "Pluto 1.1 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "pluto-1.1-flash",
        "tier": "permanent",
        "modelName": "Pluto 1.1 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "pluto-1.1-pro",
    "name": "Pluto 1.1 Pro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "pluto-1.1-pro",
        "tier": "permanent",
        "modelName": "Pluto 1.1 Pro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "pluto-1.2-flash",
    "name": "Pluto 1.2 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "pluto-1.2-flash",
        "tier": "permanent",
        "modelName": "Pluto 1.2 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "pluto-1.2-pro",
    "name": "Pluto 1.2 Pro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "merkium",
        "name": "Merkium",
        "baseUrl": "https://chat.merkium.nl/api/v1",
        "keyUrl": "https://chat.merkium.nl",
        "modelId": "pluto-1.2-pro",
        "tier": "permanent",
        "modelName": "Pluto 1.2 Pro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen-3.8-27b",
    "name": "Qwen 3.8 27B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cerebras",
        "name": "Cerebras",
        "baseUrl": "https://api.cerebras.ai/v1",
        "keyUrl": "https://cerebras.ai/inference",
        "modelId": "qwen-3.8-27b",
        "tier": "trial",
        "modelName": "Qwen 3.8 27B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen-sea-lion-v4.5-27b",
    "name": "Qwen SEA-LION v4.5 27B Instruct",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "sea-lion-api",
        "name": "SEA-LION API",
        "baseUrl": "https://api.sea-lion.ai/v1",
        "keyUrl": "https://docs.sea-lion.ai/guides/inferencing/api",
        "modelId": "aisingapore/Qwen-SEA-LION-v4.5-27B-IT",
        "tier": "permanent",
        "modelName": "Qwen SEA-LION v4.5 27B Instruct",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen2.5-7b",
    "name": "Qwen2.5 7B Instruct",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "Qwen/Qwen2.5-7B-Instruct",
        "tier": "permanent",
        "modelName": "Qwen2.5 7B Instruct",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen2.5-coder-32b-instruct",
    "name": "Qwen2.5 Coder 32B Instruct (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "anyapi",
        "name": "AnyAPI",
        "baseUrl": "https://api.anyapi.ai/v1",
        "keyUrl": "https://dash.anyapi.ai/",
        "modelId": "qwen/qwen2.5-coder-32b-instruct:free",
        "tier": "renewable",
        "modelName": "Qwen2.5 Coder 32B Instruct (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen2.5-vl-72b",
    "name": "Qwen2.5 VL 72B Instruct",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen2.5-VL-72B-Instruct",
        "tier": "permanent",
        "modelName": "Qwen2.5 VL 72B Instruct",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3-235b-2507",
    "name": "Qwen3 235B A22B Instruct 2507",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "qwen3-235b-a22b-instruct-2507",
        "tier": "trial",
        "modelName": "Qwen3 235B A22B Instruct 2507",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3-4b",
    "name": "Qwen3 4B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ai-horde",
        "name": "AI Horde (OpenAI-compatible front)",
        "baseUrl": "https://oai.aihorde.net/v1",
        "keyUrl": "https://aihorde.net",
        "modelId": "koboldcpp/Qwen3-4B",
        "tier": "permanent",
        "modelName": "Qwen3 4B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3-8b",
    "name": "Qwen3 8B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "Qwen/Qwen3-8B",
        "tier": "permanent",
        "modelName": "Qwen3 8B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3-embedding-0.6b",
    "name": "Qwen3 Embedding 0.6B",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "inpherio",
        "name": "Inpherio",
        "baseUrl": "https://inpherio.co.uk/v1",
        "keyUrl": "https://inpherio.co.uk/",
        "modelId": "qwen3-embedding:0.6b",
        "tier": "renewable",
        "modelName": "Qwen3 Embedding 0.6B",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "qwen3-vl-30b",
    "name": "Qwen3 VL 30B A3B",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "qwen3-vl-30b-a3b",
        "tier": "permanent",
        "modelName": "Qwen3 VL 30B A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-122b",
    "name": "Qwen3.5 122B A10B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Qwen/Qwen3.5-122B-A10B",
        "tier": "permanent",
        "modelName": "Qwen3.5 122B A10B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-27b",
    "name": "Qwen3.5 27B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Qwen/Qwen3.5-27B",
        "tier": "permanent",
        "modelName": "Qwen3.5 27B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-2b",
    "name": "Qwen3.5 2B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "inpherio",
        "name": "Inpherio",
        "baseUrl": "https://inpherio.co.uk/v1",
        "keyUrl": "https://inpherio.co.uk/",
        "modelId": "qwen3.5:2b",
        "tier": "renewable",
        "modelName": "Qwen3.5 2B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-35b",
    "name": "Qwen3.5 35B A3B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "Qwen/Qwen3.5-35B-A3B",
        "tier": "permanent",
        "modelName": "Qwen3.5 35B A3B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.5-9b",
    "name": "Qwen3.5 9B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen3.5-9B",
        "tier": "permanent",
        "modelName": "Qwen3.5 9B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.7-flash",
    "name": "Qwen3.7 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "bazaarlink",
        "name": "BazaarLink",
        "baseUrl": "https://api.bazaarlink.ai/v1",
        "keyUrl": "https://bazaarlink.ai/free",
        "modelId": "qwen/qwen3.7-flash:free",
        "tier": "renewable",
        "modelName": "Qwen3.7 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.7-max",
    "name": "Qwen3.7 Max",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "qwen",
        "name": "Qwen (Alibaba)",
        "baseUrl": "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
        "keyUrl": "https://bailian.console.alibabacloud.com/",
        "modelId": "qwen3.7-max",
        "tier": "trial",
        "modelName": "Qwen3.7 Max",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.7-plus",
    "name": "Qwen3.7 Plus",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "qwen",
        "name": "Qwen (Alibaba)",
        "baseUrl": "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
        "keyUrl": "https://bailian.console.alibabacloud.com/",
        "modelId": "qwen3.7-plus",
        "tier": "trial",
        "modelName": "Qwen3.7 Plus",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3.8-max",
    "name": "Qwen3.8 Max",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "qwen",
        "name": "Qwen (Alibaba)",
        "baseUrl": "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
        "keyUrl": "https://bailian.console.alibabacloud.com/",
        "modelId": "qwen3.8-max",
        "tier": "trial",
        "modelName": "Qwen3.8 Max",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen3guard-gen-0.6b",
    "name": "Qwen3Guard-Gen-0.6B (Beta)",
    "type": "moderation",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen3Guard-Gen-0.6B",
        "tier": "permanent",
        "modelName": "Qwen3Guard-Gen-0.6B (Beta)",
        "type": "moderation"
      }
    ]
  },
  {
    "family": "qwen3guard-gen-8b",
    "name": "Qwen3Guard-Gen-8B (Beta)",
    "type": "moderation",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "Qwen3Guard-Gen-8B",
        "tier": "permanent",
        "modelName": "Qwen3Guard-Gen-8B (Beta)",
        "type": "moderation"
      }
    ]
  },
  {
    "family": "qwen4-35b",
    "name": "Qwen4 35B-A3B (Uncensored)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "bf16",
        "name": "BF16",
        "baseUrl": "https://api.bf16.ai/v1",
        "keyUrl": "https://bf16.ai/",
        "modelId": "qwen/qwen4-35b-a3b-uncensored",
        "tier": "trial",
        "modelName": "Qwen4 35B-A3B (Uncensored)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen4-max",
    "name": "Qwen4 Max",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nous-portal",
        "name": "Nous Portal",
        "baseUrl": "https://inference-api.nousresearch.com/v1",
        "keyUrl": "https://portal.nousresearch.com",
        "modelId": "qwen/qwen4-max:free",
        "tier": "permanent",
        "modelName": "Qwen4 Max",
        "type": "chat"
      }
    ]
  },
  {
    "family": "reflection-beam-1.0",
    "name": "Reflection Beam 1.0",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kilo-ai-gateway",
        "name": "Kilo AI Gateway",
        "baseUrl": "https://ai-gateway.kilo.ai/api/v1",
        "keyUrl": "https://kilo.ai/gateway",
        "modelId": "reflection/beam-free",
        "tier": "permanent",
        "modelName": "Reflection Beam 1.0",
        "type": "chat"
      }
    ]
  },
  {
    "family": "rerank-2.5",
    "name": "Rerank 2.5",
    "type": "rerank",
    "vision": false,
    "options": [
      {
        "provider": "voyage-ai",
        "name": "Voyage AI (embeddings & rerankers)",
        "baseUrl": "https://api.voyageai.com/v1",
        "keyUrl": "https://docs.voyageai.com/docs/pricing",
        "modelId": "rerank-2.5",
        "tier": "trial",
        "modelName": "Rerank 2.5",
        "type": "rerank"
      }
    ]
  },
  {
    "family": "riva-translate-4b-v2",
    "name": "Riva Translate 4B v2",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nvidia-nim",
        "name": "NVIDIA NIM",
        "baseUrl": "https://integrate.api.nvidia.com/v1",
        "keyUrl": "https://build.nvidia.com/explore/discover",
        "modelId": "nvidia/riva-translate-4b-instruct-v2",
        "tier": "permanent",
        "modelName": "Riva Translate 4B v2",
        "type": "chat"
      }
    ]
  },
  {
    "family": "rocinante-xl-16b",
    "name": "Rocinante XL 16B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ai-horde",
        "name": "AI Horde (OpenAI-compatible front)",
        "baseUrl": "https://oai.aihorde.net/v1",
        "keyUrl": "https://aihorde.net",
        "modelId": "koboldcpp/Rocinante-XL-16B-v1",
        "tier": "permanent",
        "modelName": "Rocinante XL 16B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "sapphira-l3.3-70b",
    "name": "Sapphira L3.3 70B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "meganova-ai",
        "name": "MegaNova AI",
        "baseUrl": "https://api.meganova.ai/v1",
        "keyUrl": "https://docs.meganova.ai/tiers",
        "modelId": "BruhzWater/Sapphira-L3.3-70b-0.1",
        "tier": "renewable",
        "modelName": "Sapphira L3.3 70B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "sarvam-105b",
    "name": "Sarvam 105B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "sarvam-ai",
        "name": "Sarvam AI",
        "baseUrl": "https://api.sarvam.ai/v1",
        "keyUrl": "https://www.sarvam.ai/api-pricing",
        "modelId": "sarvam-105b",
        "tier": "trial",
        "modelName": "Sarvam 105B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "sarvam-105b-conversations",
    "name": "Sarvam 105B Conversations",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "sarvam-ai",
        "name": "Sarvam AI",
        "baseUrl": "https://api.sarvam.ai/v1",
        "keyUrl": "https://www.sarvam.ai/api-pricing",
        "modelId": "sarvam-105b-conversations",
        "tier": "trial",
        "modelName": "Sarvam 105B Conversations",
        "type": "chat"
      }
    ]
  },
  {
    "family": "sea-guard",
    "name": "SEA-Guard (safety)",
    "type": "moderation",
    "vision": false,
    "options": [
      {
        "provider": "sea-lion-api",
        "name": "SEA-LION API",
        "baseUrl": "https://api.sea-lion.ai/v1",
        "keyUrl": "https://docs.sea-lion.ai/guides/inferencing/api",
        "modelId": "aisingapore/SEA-Guard",
        "tier": "permanent",
        "modelName": "SEA-Guard (safety)",
        "type": "moderation"
      }
    ]
  },
  {
    "family": "sea-lion-27b",
    "name": "SEA-LION 27B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "kiosapi-id",
        "name": "Kiosapi.id",
        "baseUrl": "https://api.kiosapi.id/v1",
        "keyUrl": "https://kiosapi.id/pricing",
        "modelId": "aisingapore/sea-lion-27b",
        "tier": "renewable",
        "modelName": "SEA-LION 27B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "sea-lion-embedding-600m",
    "name": "SEA-LION Embedding 600M",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "sea-lion-api",
        "name": "SEA-LION API",
        "baseUrl": "https://api.sea-lion.ai/v1",
        "keyUrl": "https://docs.sea-lion.ai/guides/inferencing/api",
        "modelId": "aisingapore/SEA-LION-ModernBERT-Embedding-600M",
        "tier": "permanent",
        "modelName": "SEA-LION Embedding 600M",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "sensenova-6.8-flash-lite",
    "name": "SenseNova 6.8 Flash Lite",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "sensenova",
        "name": "SenseNova (SenseTime)",
        "baseUrl": "https://token.sensenova.cn/v1",
        "keyUrl": "https://www.sensenova.cn/token-plan",
        "modelId": "sensenova-6.8-flash-lite",
        "tier": "permanent",
        "modelName": "SenseNova 6.8 Flash Lite",
        "type": "chat"
      }
    ]
  },
  {
    "family": "solaria-3",
    "name": "Solaria 3",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "solaria-3",
        "tier": "permanent",
        "modelName": "Solaria 3",
        "type": "chat"
      }
    ]
  },
  {
    "family": "spark-lite",
    "name": "Spark Lite",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "iflytek-spark-lite",
        "name": "iFlytek Spark Lite",
        "baseUrl": "https://spark-api-open.xf-yun.com/v1",
        "keyUrl": "https://www.xfyun.cn/doc/spark/HTTP调用文档.html",
        "modelId": "lite",
        "tier": "permanent",
        "modelName": "Spark Lite",
        "type": "chat"
      }
    ]
  },
  {
    "family": "stable-diffusion-xl-base-v10",
    "name": "stable-diffusion-xl-base-v10",
    "type": "image",
    "vision": false,
    "options": [
      {
        "provider": "ovh-ai-endpoints",
        "name": "OVH AI Endpoints",
        "baseUrl": "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1",
        "keyUrl": "https://endpoints.ai.cloud.ovh.net/",
        "modelId": "stable-diffusion-xl-base-v10",
        "tier": "permanent",
        "modelName": "stable-diffusion-xl-base-v10",
        "type": "image"
      }
    ]
  },
  {
    "family": "step-3.5-flash",
    "name": "Step 3.5 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "stepfun-ai/Step-3.5-Flash",
        "tier": "permanent",
        "modelName": "Step 3.5 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "step-3.7-flash",
    "name": "Step 3.7 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "modelscope",
        "name": "ModelScope",
        "baseUrl": "https://api-inference.modelscope.cn/v1",
        "keyUrl": "https://modelscope.cn",
        "modelId": "stepfun-ai/Step-3.7-Flash",
        "tier": "permanent",
        "modelName": "Step 3.7 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "step-5-preview",
    "name": "Step 5 Preview",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "blockrun",
        "name": "BlockRun",
        "baseUrl": "https://blockrun.ai/api/v1",
        "keyUrl": "https://blockrun.ai/free",
        "modelId": "stepfun/step-5-preview",
        "tier": "permanent",
        "modelName": "Step 5 Preview",
        "type": "chat"
      }
    ]
  },
  {
    "family": "stepfun-step-3.7-flash",
    "name": "StepFun Step 3.7 Flash",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nous-portal",
        "name": "Nous Portal",
        "baseUrl": "https://inference-api.nousresearch.com/v1",
        "keyUrl": "https://portal.nousresearch.com",
        "modelId": "stepfun/step-3.7-flash:free",
        "tier": "permanent",
        "modelName": "StepFun Step 3.7 Flash",
        "type": "chat"
      }
    ]
  },
  {
    "family": "tencent-hy3",
    "name": "Tencent Hy3 (Free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "orcarouter",
        "name": "OrcaRouter",
        "baseUrl": "https://api.orcarouter.ai/v1",
        "keyUrl": "https://www.orcarouter.ai/",
        "modelId": "tencent/hy3-free",
        "tier": "renewable",
        "modelName": "Tencent Hy3 (Free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "tencent-hy4",
    "name": "Tencent Hy4 preview (Free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "orcarouter",
        "name": "OrcaRouter",
        "baseUrl": "https://api.orcarouter.ai/v1",
        "keyUrl": "https://www.orcarouter.ai/",
        "modelId": "tencent/hy4-preview-free",
        "tier": "renewable",
        "modelName": "Tencent Hy4 preview (Free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "th-rudder",
    "name": "TH-Rudder",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "token-harbor",
        "name": "Token Harbor",
        "baseUrl": "https://tokenharbor.ai/v1",
        "keyUrl": "https://tokenharbor.ai",
        "modelId": "th-rudder",
        "tier": "renewable",
        "modelName": "TH-Rudder",
        "type": "chat"
      }
    ]
  },
  {
    "family": "typhoon-2.5-30b",
    "name": "Typhoon 2.5 30B A3B Instruct",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "opentyphoon",
        "name": "OpenTyphoon (Typhoon API)",
        "baseUrl": "https://api.opentyphoon.ai/v1",
        "keyUrl": "https://opentyphoon.ai",
        "modelId": "typhoon-v2.5-30b-a3b-instruct",
        "tier": "permanent",
        "modelName": "Typhoon 2.5 30B A3B Instruct",
        "type": "chat"
      }
    ]
  },
  {
    "family": "typhoon-ocr-1.5",
    "name": "Typhoon OCR 1.5",
    "type": "ocr",
    "vision": false,
    "options": [
      {
        "provider": "opentyphoon",
        "name": "OpenTyphoon (Typhoon API)",
        "baseUrl": "https://api.opentyphoon.ai/v1",
        "keyUrl": "https://opentyphoon.ai",
        "modelId": "typhoon-ocr-v1.5",
        "tier": "permanent",
        "modelName": "Typhoon OCR 1.5",
        "type": "ocr"
      }
    ]
  },
  {
    "family": "upstage-solar-mini-4",
    "name": "Upstage Solar Mini 4",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "nous-portal",
        "name": "Nous Portal",
        "baseUrl": "https://inference-api.nousresearch.com/v1",
        "keyUrl": "https://portal.nousresearch.com",
        "modelId": "upstage/solar-mini4:free",
        "tier": "permanent",
        "modelName": "Upstage Solar Mini 4",
        "type": "chat"
      }
    ]
  },
  {
    "family": "voxtral-small-24b",
    "name": "Voxtral Small 24B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "scaleway-generative-apis",
        "name": "Scaleway Generative APIs",
        "baseUrl": "https://api.scaleway.ai/v1",
        "keyUrl": "https://console.scaleway.com/generative-api/models",
        "modelId": "voxtral-small-24b-2507",
        "tier": "trial",
        "modelName": "Voxtral Small 24B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "voyage-4",
    "name": "Voyage 4",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "voyage-ai",
        "name": "Voyage AI (embeddings & rerankers)",
        "baseUrl": "https://api.voyageai.com/v1",
        "keyUrl": "https://docs.voyageai.com/docs/pricing",
        "modelId": "voyage-4",
        "tier": "trial",
        "modelName": "Voyage 4",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "voyage-4-large",
    "name": "Voyage 4 Large",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "voyage-ai",
        "name": "Voyage AI (embeddings & rerankers)",
        "baseUrl": "https://api.voyageai.com/v1",
        "keyUrl": "https://docs.voyageai.com/docs/pricing",
        "modelId": "voyage-4-large",
        "tier": "trial",
        "modelName": "Voyage 4 Large",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "voyage-4-lite",
    "name": "Voyage 4 Lite",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "voyage-ai",
        "name": "Voyage AI (embeddings & rerankers)",
        "baseUrl": "https://api.voyageai.com/v1",
        "keyUrl": "https://docs.voyageai.com/docs/pricing",
        "modelId": "voyage-4-lite",
        "tier": "trial",
        "modelName": "Voyage 4 Lite",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "voyage-code-3",
    "name": "Voyage Code 3",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "voyage-ai",
        "name": "Voyage AI (embeddings & rerankers)",
        "baseUrl": "https://api.voyageai.com/v1",
        "keyUrl": "https://docs.voyageai.com/docs/pricing",
        "modelId": "voyage-code-3",
        "tier": "trial",
        "modelName": "Voyage Code 3",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "voyage-multimodal-3.5",
    "name": "Voyage Multimodal 3.5",
    "type": "embedding",
    "vision": false,
    "options": [
      {
        "provider": "voyage-ai",
        "name": "Voyage AI (embeddings & rerankers)",
        "baseUrl": "https://api.voyageai.com/v1",
        "keyUrl": "https://docs.voyageai.com/docs/pricing",
        "modelId": "voyage-multimodal-3.5",
        "tier": "trial",
        "modelName": "Voyage Multimodal 3.5",
        "type": "embedding"
      }
    ]
  },
  {
    "family": "xiaomi-mimo-v2.6-pro",
    "name": "Xiaomi MiMo V2.6 Pro (free)",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "aihubmix",
        "name": "AIHubMix (free models)",
        "baseUrl": "https://aihubmix.com/v1",
        "keyUrl": "https://aihubmix.com",
        "modelId": "xiaomi-mimo-v2.6-pro-free",
        "tier": "renewable",
        "modelName": "Xiaomi MiMo V2.6 Pro (free)",
        "type": "chat"
      }
    ]
  },
  {
    "family": "xing4.0-29b",
    "name": "Xing4.0 29B A4B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "siliconflow",
        "name": "SiliconFlow",
        "baseUrl": "https://api.siliconflow.cn/v1",
        "keyUrl": "https://www.siliconflow.cn/pricing",
        "modelId": "XingChenAGI/Xing4.0-29B",
        "tier": "permanent",
        "modelName": "Xing4.0 29B A4B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "zen-coder",
    "name": "Zen Coder",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "hanzo-ai",
        "name": "Hanzo AI",
        "baseUrl": "https://api.hanzo.ai/v1",
        "keyUrl": "https://hanzo.ai/",
        "modelId": "zen-coder",
        "tier": "renewable",
        "modelName": "Zen Coder",
        "type": "chat"
      }
    ]
  },
  {
    "family": "zen-vl",
    "name": "Zen VL",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "hanzo-ai",
        "name": "Hanzo AI",
        "baseUrl": "https://api.hanzo.ai/v1",
        "keyUrl": "https://hanzo.ai/",
        "modelId": "zen-vl",
        "tier": "renewable",
        "modelName": "Zen VL",
        "type": "chat"
      }
    ]
  },
  {
    "family": "flux.2-dev",
    "name": "FLUX.2 Dev (image)",
    "type": "image",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/black-forest-labs/flux-2-dev",
        "tier": "permanent",
        "modelName": "FLUX.2 Dev (image)",
        "type": "image"
      }
    ]
  },
  {
    "family": "eurollm-9b",
    "name": "EuroLLM 9B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/utter-project/eurollm-9b-it",
        "tier": "permanent",
        "modelName": "EuroLLM 9B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "apertus-v1.5-8b",
    "name": "Apertus v1.5 8B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/swiss-ai/apertus-v1.5-8b",
        "tier": "permanent",
        "modelName": "Apertus v1.5 8B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "granite-4.0-h-micro",
    "name": "Granite 4.0 H Micro",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/ibm-granite/granite-4.0-h-micro",
        "tier": "permanent",
        "modelName": "Granite 4.0 H Micro",
        "type": "chat"
      }
    ]
  },
  {
    "family": "gemma-sea-lion-v4-27b",
    "name": "Gemma SEA-LION v4 27B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/aisingapore/gemma-sea-lion-v4-27b-it",
        "tier": "permanent",
        "modelName": "Gemma SEA-LION v4 27B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "qwen2.5-coder-32b",
    "name": "Qwen2.5 Coder 32B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/qwen/qwen2.5-coder-32b-instruct",
        "tier": "permanent",
        "modelName": "Qwen2.5 Coder 32B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "llama-3.2-11b-vision",
    "name": "Llama 3.2 11B Vision",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/meta/llama-3.2-11b-vision-instruct",
        "tier": "permanent",
        "modelName": "Llama 3.2 11B Vision",
        "type": "chat"
      }
    ]
  },
  {
    "family": "mistral-small-3.1-24b",
    "name": "Mistral Small 3.1 24B",
    "type": "chat",
    "vision": false,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/mistralai/mistral-small-3.1-24b-instruct",
        "tier": "permanent",
        "modelName": "Mistral Small 3.1 24B",
        "type": "chat"
      }
    ]
  },
  {
    "family": "llama-4-scout-17b",
    "name": "Llama 4 Scout 17B",
    "type": "chat",
    "vision": true,
    "options": [
      {
        "provider": "cloudflare-workers-ai",
        "name": "Cloudflare Workers AI",
        "baseUrl": "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1",
        "keyUrl": "https://dash.cloudflare.com/",
        "modelId": "@cf/meta/llama-4-scout-17b-16e-instruct",
        "tier": "permanent",
        "modelName": "Llama 4 Scout 17B",
        "type": "chat"
      }
    ]
  }
]
