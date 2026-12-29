"""Hash the HTTP response before navigation. Avoid the DevTools body cache limit."""
import hashlib

def open_release(page,url,expected):
    response=page.request.get(url,max_redirects=0,timeout=60000)
    try:
        assert response.status==200 and response.url==url
        assert hashlib.sha256(response.body()).hexdigest()==expected
    finally:
        response.dispose()
    # Use a regular browser navigation as well, with no route interception.
    browser_response=page.goto(url,timeout=60000)
    assert browser_response.status==200 and page.url==url
    return browser_response
