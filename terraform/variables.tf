variable "aws_region" {
  description = "Région AWS"
  type        = string
  default     = "eu-north-1"
}

variable "project_name" {
  description = "Nom du projet"
  type        = string
  default     = "gestion-dossiers"
}

variable "vpc_cidr" {
  description = "CIDR block pour le VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "azs" {
  description = "Zones de disponibilité (Multi-AZ)"
  type        = list(string)
  default     = ["eu-north-1a", "eu-north-1b"]
}

variable "key_name" {
  description = "Nom de la paire de clés SSH pour le bastion"
  type        = string
  default     = "gestion-dossiers" # Le nom de ta clé SSH créée au chapitre 2.4
}