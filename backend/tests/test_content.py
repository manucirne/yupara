"""Content API: drafts stay private, slugs and folders stay stable."""
from __future__ import annotations


def new_tour(**overrides):
    return {
        'title': 'Canoagem ao Amanhecer',
        'category': 'água',
        'description': 'Remar no silêncio dos igarapés.',
        'media': [],
        'attributes': [],
        'includes': [],
        'excludes': [],
        'featured': False,
        'sort_order': 1,
        'status': 'draft',
        **overrides,
    }


def test_public_content_hides_drafts(admin, api):
    created = admin.post('/api/admin/tours', json=new_tour()).json()

    public = api.get('/api/content').json()
    assert created['id'] not in [tour['id'] for tour in public['tours']]

    # The authenticated view still sees it, which is what the admin edits.
    overview = admin.get('/api/admin/overview').json()
    assert created['id'] in [tour['id'] for tour in overview['tours']]


def test_slug_and_route_are_derived_from_the_title(admin):
    tour = admin.post('/api/admin/tours', json=new_tour()).json()

    assert tour['slug'] == 'canoagem-ao-amanhecer'
    assert tour['route'] == '/passeios/canoagem-ao-amanhecer'
    assert tour['id'] == 'canoagem-ao-amanhecer'


def test_duplicate_titles_get_distinct_slugs(admin):
    first = admin.post('/api/admin/tours', json=new_tour()).json()
    second = admin.post('/api/admin/tours', json=new_tour()).json()

    assert first['slug'] != second['slug']
    assert second['slug'] == 'canoagem-ao-amanhecer-2'


def test_renaming_keeps_the_id_so_media_stays_put(admin):
    tour = admin.post('/api/admin/tours', json=new_tour()).json()
    renamed = admin.put(f'/api/admin/tours/{tour["id"]}', json=new_tour(title='Outro Nome')).json()

    # The id is the media folder; moving it would orphan every uploaded photo.
    assert renamed['id'] == tour['id']
    assert renamed['slug'] == 'outro-nome'


def test_reorder_sets_sort_order(admin):
    first = admin.post('/api/admin/tours', json=new_tour(title='Primeiro')).json()
    second = admin.post('/api/admin/tours', json=new_tour(title='Segundo')).json()

    assert admin.put('/api/admin/order/tours', json=[second['id'], first['id']]).status_code == 204

    tours = {tour['id']: tour['sort_order'] for tour in admin.get('/api/admin/overview').json()['tours']}
    assert tours[second['id']] < tours[first['id']]


def test_media_items_survive_a_round_trip(admin):
    media = [{
        'kind': 'embed', 'src': 'dQw4w9WgXcQ', 'widths': [], 'poster': None,
        'provider': 'youtube', 'alt': '', 'caption': 'Nosso vídeo', 'position': 'center',
    }]
    tour = admin.post('/api/admin/tours', json=new_tour(media=media, status='published')).json()

    stored = admin.get('/api/admin/overview').json()['tours']
    saved = next(item for item in stored if item['id'] == tour['id'])
    assert saved['media'][0]['provider'] == 'youtube'
    assert saved['media'][0]['caption'] == 'Nosso vídeo'


def test_deleting_a_tour_removes_it(admin):
    tour = admin.post('/api/admin/tours', json=new_tour()).json()

    assert admin.delete(f'/api/admin/tours/{tour["id"]}').status_code == 204
    assert tour['id'] not in [item['id'] for item in admin.get('/api/admin/overview').json()['tours']]


def test_seeded_site_is_usable_out_of_the_box(api):
    content = api.get('/api/content').json()

    assert len(content['tours']) == 15
    assert content['galleries'][0]['slug'] == 'home'
    assert all(tour['media'] for tour in content['tours'])


def test_recreating_a_freed_up_title_does_not_overwrite_the_renamed_item(admin):
    """Ids and slugs diverge after a rename; a new item must not claim the id."""
    original = admin.post('/api/admin/tours', json=new_tour(title='Travessia do Igarapé')).json()
    assert original['id'] == 'travessia-do-igarape'

    admin.put(f'/api/admin/tours/{original["id"]}', json=new_tour(title='Outro Rumo'))

    # 'travessia-do-igarape' is a free slug again, but its id is still taken.
    recreated = admin.post('/api/admin/tours', json=new_tour(title='Travessia do Igarapé')).json()
    assert recreated['id'] != original['id']

    tours = {tour['id']: tour['title'] for tour in admin.get('/api/admin/overview').json()['tours']}
    assert tours[original['id']] == 'Outro Rumo'
    assert tours[recreated['id']] == 'Travessia do Igarapé'
