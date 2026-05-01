#!/usr/bin/env python3
"""
Script d'import produit Shopify via Admin GraphQL API
Produit : Miroir à fronton au lion — France, XIXe siècle
"""
import json, requests, csv, sys

STORE   = "cwqh9t-gx.myshopify.com"
API_VER = "2024-07"
URL     = f"https://{STORE}/admin/api/{API_VER}/graphql.json"
TOKEN   = open("/tmp/shopify_token.txt").read().strip()
HEADERS = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}

DESCRIPTION_HTML = (
    "<p><em>Pièce unique — disponibilité immédiate.</em></p>"
    "<p>Miroir de trumeau en bois doré sculpté, France, second Empire. "
    "Le fronton est centré d'une tête de lion en haut-relief, encadrée de volutes "
    "et d'enroulements feuillagés d'une grande finesse d'exécution. "
    "La glace ancienne, foxée de manière naturelle, porte la mémoire du temps "
    "— une patine irréproductible.</p>"
    "<p>Une pièce de caractère, immédiatement habitable.</p>"
    "<details><summary>AUTHENTICITÉ &amp; PROVENANCE</summary>"
    "<p>Chaque pièce Maison C&#x153;ur est garantie d'époque et d'origine. "
    "La patine et les marques du temps sont inhérentes à l'objet — jamais des défauts.</p></details>"
    "<details><summary>DÉTAILS</summary>"
    "<p>Époque : XIXe siècle, France — second Empire.<br>"
    "Matière : Bois doré sculpté, glace ancienne.<br>"
    "État : Très bon état de présentation, patine d'origine intacte.<br>"
    "Dimensions : disponibles sur demande.<br>"
    "Poids estimé : 15 kg.</p></details>"
    "<details><summary>LIVRAISON</summary>"
    "<p>Livraison soignée sur rendez-vous, France métropolitaine.<br>"
    "Retrait à Paris possible sur rendez-vous.<br>"
    "Sélectionnez votre pays pour connaître les conditions d'expédition.</p></details>"
    "<details><summary>UNE QUESTION SUR CETTE PIÈCE ?</summary>"
    "<p>Contactez-nous — <a href=\"mailto:hello@maisoncoeur.fr\">hello@maisoncoeur.fr</a><br>"
    "Réponse sous 24h.</p></details>"
)


def gql(query, variables=None):
    payload = {"query": query}
    if variables:
        payload["variables"] = variables
    r = requests.post(URL, headers=HEADERS, json=payload)
    r.raise_for_status()
    data = r.json()
    if "errors" in data:
        raise RuntimeError(f"GraphQL errors: {data['errors']}")
    return data["data"]


# ── 1. Créer le CSV Shopify ─────────────────────────────────────────────────

CSV_PATH = "/workspaces/ok/product-miroir-fronton-lion.csv"

rows = [
    [
        "Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Published",
        "Option1 Name", "Option1 Value",
        "Variant Grams", "Variant Inventory Tracker",
        "Variant Inventory Qty", "Variant Inventory Policy",
        "Variant Fulfillment Service", "Variant Price",
        "Variant Requires Shipping", "Variant Taxable", "Status"
    ],
    [
        "miroir-fronton-lion",
        "Miroir à fronton au lion — France, XIXe siècle",
        DESCRIPTION_HTML,
        "Maison Cœur",
        "Miroir",
        "VINTAGE,PIÈCE UNIQUE",
        "TRUE",
        "Titre", "Par défaut",
        "15000",
        "shopify",
        "1",
        "deny",
        "manual",
        "750.00",
        "TRUE",
        "TRUE",
        "active"
    ]
]

with open(CSV_PATH, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f, quoting=csv.QUOTE_ALL)
    writer.writerows(rows)

print(f"✓ CSV créé : {CSV_PATH}")


# ── 2. Récupérer l'ID de l'emplacement principal ────────────────────────────

loc_data = gql("{ locations(first: 1) { edges { node { id name } } } }")
location_id = loc_data["locations"]["edges"][0]["node"]["id"]
location_name = loc_data["locations"]["edges"][0]["node"]["name"]
print(f"✓ Emplacement : {location_name} ({location_id})")


# ── 3. Trouver ou créer la collection « Miroirs » ───────────────────────────

coll_data = gql("""
{
  collections(first: 50, query: "title:Miroirs") {
    edges { node { id title handle } }
  }
}
""")

collection_id = None
for edge in coll_data["collections"]["edges"]:
    if edge["node"]["title"].lower() == "miroirs":
        collection_id = edge["node"]["id"]
        print(f"✓ Collection existante : {edge['node']['title']} ({collection_id})")
        break

if not collection_id:
    create_coll = gql("""
    mutation createCollection($input: CollectionInput!) {
      collectionCreate(input: $input) {
        collection { id title handle }
        userErrors { field message }
      }
    }
    """, {"input": {"title": "Miroirs", "handle": "miroirs"}})
    errors = create_coll["collectionCreate"]["userErrors"]
    if errors:
        raise RuntimeError(f"Erreur création collection : {errors}")
    collection_id = create_coll["collectionCreate"]["collection"]["id"]
    print(f"✓ Collection créée : Miroirs ({collection_id})")


# ── 4. Créer le produit ─────────────────────────────────────────────────────

product_mutation = """
mutation productCreate($input: ProductInput!) {
  productCreate(input: $input) {
    product {
      id
      handle
      title
      status
      variants(first: 1) {
        edges {
          node {
            id
            price
            inventoryPolicy
            inventoryItem { id }
          }
        }
      }
    }
    userErrors { field message }
  }
}
"""

product_input = {
    "title":           "Miroir à fronton au lion — France, XIXe siècle",
    "handle":          "miroir-fronton-lion",
    "descriptionHtml": DESCRIPTION_HTML,
    "vendor":          "Maison Cœur",
    "productType":     "Miroir",
    "tags":            ["VINTAGE", "PIÈCE UNIQUE"],
    "status":          "ACTIVE",
    "variants": [{
        "price":             "750.00",
        "inventoryPolicy":   "DENY",
        "inventoryManagement": "SHOPIFY",
        "requiresShipping":  True,
        "taxable":           True,
        "weight":            15.0,
        "weightUnit":        "KILOGRAMS"
    }]
}

prod_data = gql(product_mutation, {"input": product_input})
errors = prod_data["productCreate"]["userErrors"]
if errors:
    raise RuntimeError(f"Erreur création produit : {errors}")

product    = prod_data["productCreate"]["product"]
product_id = product["id"]
variant    = product["variants"]["edges"][0]["node"]
variant_id = variant["id"]
inv_item_id = variant["inventoryItem"]["id"]

print(f"✓ Produit créé : {product['title']}")
print(f"  ID      : {product_id}")
print(f"  Handle  : {product['handle']}")
print(f"  Statut  : {product['status']}")


# ── 5. Définir l'inventaire (1 unité, ne pas continuer si rupture) ──────────

inv_mutation = """
mutation inventorySet($input: InventorySetQuantitiesInput!) {
  inventorySetQuantities(input: $input) {
    inventoryAdjustmentGroup { reason }
    userErrors { field message }
  }
}
"""

inv_input = {
    "name":   "available",
    "reason": "correction",
    "quantities": [{
        "inventoryItemId": inv_item_id,
        "locationId":      location_id,
        "quantity":        1
    }]
}

inv_data = gql(inv_mutation, {"input": inv_input})
inv_errors = inv_data["inventorySetQuantities"]["userErrors"]
if inv_errors:
    print(f"⚠ Avertissement inventaire : {inv_errors}")
else:
    print(f"✓ Inventaire défini : 1 unité (politique : DENY)")


# ── 6. Ajouter le produit à la collection « Miroirs » ──────────────────────

add_mutation = """
mutation collectionAddProducts($id: ID!, $productIds: [ID!]!) {
  collectionAddProducts(id: $id, productIds: $productIds) {
    collection { id title productsCount { count } }
    userErrors { field message }
  }
}
"""

add_data = gql(add_mutation, {"id": collection_id, "productIds": [product_id]})
add_errors = add_data["collectionAddProducts"]["userErrors"]
if add_errors:
    print(f"⚠ Avertissement collection : {add_errors}")
else:
    count = add_data["collectionAddProducts"]["collection"]["productsCount"]["count"]
    print(f"✓ Produit ajouté à la collection Miroirs ({count} produit(s) total)")


# ── Résumé ──────────────────────────────────────────────────────────────────

numeric_id = product_id.split("/")[-1]
print()
print("═══════════════════════════════════════════════════════")
print("  IMPORT TERMINÉ")
print(f"  Produit ID  : {numeric_id}")
print(f"  Admin URL   : https://{STORE}/admin/products/{numeric_id}")
print(f"  CSV         : {CSV_PATH}")
print("═══════════════════════════════════════════════════════")
