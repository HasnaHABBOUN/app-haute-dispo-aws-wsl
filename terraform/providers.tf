terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Etat distant (optionnel). Si vous avez deja cree le bucket d'etat,
  # decommentez ce bloc et mettez le nom de votre bucket.
  # backend "s3" {
  #   bucket       = "REMPLACER-PAR-VOTRE-BUCKET-TFSTATE"
  #   key          = "gestion-dossiers/terraform.tfstate"
  #   region       = "eu-west-3"
  #   encrypt      = true
  #   use_lockfile = true
  # }
}

provider "aws" {
  region = var.region
  default_tags {
    tags = {
      Project   = var.project
      ManagedBy = "terraform"
    }
  }
}

data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  azs = slice(data.aws_availability_zones.available.names, 0, 2)
}
