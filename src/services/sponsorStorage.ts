/**
 * SERVIÇO DE STORAGE PARA PATROCINADORES
 * 
 * Gerencia upload, listagem e remoção de logos de patrocinadores
 * usando Lovable Cloud Storage.
 */

import { supabase } from "@/integrations/supabase/client";

const BUCKET_NAME = "sponsors";

export interface SponsorFile {
  id: string;
  name: string;
  url: string;
  createdAt: string;
}

/**
 * Faz upload de um arquivo de logo
 */
export const uploadSponsorLogo = async (file: File): Promise<SponsorFile | null> => {
  try {
    // Gera nome único para o arquivo
    const timestamp = Date.now();
    const extension = file.name.split('.').pop() || 'png';
    const fileName = `logo_${timestamp}.${extension}`;

    // Faz upload
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error("Erro no upload:", error);
      return null;
    }

    // Obtém URL pública
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path);

    return {
      id: data.path,
      name: file.name,
      url: urlData.publicUrl,
      createdAt: new Date().toISOString()
    };
  } catch (err) {
    console.error("Erro ao fazer upload:", err);
    return null;
  }
};

/**
 * Lista todos os logos de patrocinadores
 */
export const listSponsorLogos = async (): Promise<SponsorFile[]> => {
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' }
      });

    if (error) {
      console.error("Erro ao listar logos:", error);
      return [];
    }

    // Filtra apenas arquivos (não pastas) e gera URLs públicas
    return data
      .filter(item => !item.id.endsWith('/'))
      .map(item => {
        const { data: urlData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(item.name);

        return {
          id: item.name,
          name: item.name,
          url: urlData.publicUrl,
          createdAt: item.created_at || new Date().toISOString()
        };
      });
  } catch (err) {
    console.error("Erro ao listar logos:", err);
    return [];
  }
};

/**
 * Remove um logo de patrocinador
 */
export const deleteSponsorLogo = async (fileName: string): Promise<boolean> => {
  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([fileName]);

    if (error) {
      console.error("Erro ao deletar logo:", error);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Erro ao deletar logo:", err);
    return false;
  }
};

/**
 * Faz upload de múltiplos arquivos
 */
export const uploadMultipleSponsorLogos = async (files: FileList): Promise<SponsorFile[]> => {
  const results: SponsorFile[] = [];

  for (const file of Array.from(files)) {
    const result = await uploadSponsorLogo(file);
    if (result) {
      results.push(result);
    }
  }

  return results;
};
